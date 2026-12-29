import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { builtCount } from "../authored-measures/builtCount";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { PROJECTILE_BANDS } from "../projectile-geometry/PROJECTILE_BANDS";
import { PROJECTILE_DRESS } from "../projectile-geometry/PROJECTILE_DRESS";
import { PROJECTILE_SHAFTS } from "../projectile-geometry/PROJECTILE_SHAFTS";
import { solidBallDiameter } from "../projectile-geometry/solidBallDiameter";
import { PROJECTILE_MODELS } from "../stage-prop-geometry/PROJECTILE_MODELS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { projectileBall } from "./projectileBall";
import { projectileCartridge } from "./projectileCartridge";
import { projectileShaft } from "./projectileShaft";

type Kind = AutoMovieArchetypeProjectile.Kind;
type CastKind = AutoMovieArchetypeProjectile.CastKind;
type ShaftKind = AutoMovieArchetypeProjectile.ShaftKind;
type Figures = Readonly<Record<AutoMovieArchetypeProjectile.Dimension, number>>;
type Reference = typeof AutoMovieArchetypeProjectile.REFERENCE;
type Projectile = Pick<IObjectPart, "kg" | "pieces" | "sites" | "counts">;

/** Estimated density of a grenade's filled steel body and of its fuze, kg/m³. */
const GRENADE: number = 2600;

/** What each ball is made of where its author says nothing. */
const BALLS: Readonly<Record<CastKind, Pick<IObjectPart.IPiece, "matter" | "kgPerM3">>> = {
  ball: { matter: "lead" },
  roundShot: { matter: "iron" },
  grenade: { matter: "steel", kgPerM3: GRENADE },
};

/** A ball at rest on the origin, or an arrow, a bolt or a cartridge up `+Y` from it. */
export function declareProjectilePart(
  params: AutoMovieArchetypeProjectile.IPartParams,
  reference: Reference,
): IAutoMoviePartAssembly {
  const projectile: Projectile = declared(params, reference);
  return declareObjectPart({
    ...projectile,
    pieces: dressPieces(projectile.pieces, PROJECTILE_DRESS[params.kind ?? "arrow"]),
  });
}

function declared(
  params: AutoMovieArchetypeProjectile.IPartParams,
  reference: Reference,
): Projectile {
  switch (params.kind) {
    case "ball":
    case "roundShot":
    case "grenade":
      return ballOf(params.kind, params, reference);
    case "stone":
      return stoneOf(params);
    case "cartridge": {
      const { diameter, length, mass } = figuresOf("cartridge", undefined, reference);
      const { size, kg } = ownSizes({ diameter, length, mass }, params);
      return { ...projectileCartridge(size.diameter, size.length), kg };
    }
    case "bolt":
      return shaftOf("bolt", params, reference);
    case "arrow":
    case undefined:
      return shaftOf("arrow", params, reference);
  }
}

/** The figures of a kind's first read object with what another one's record states. */
function figuresOf(
  kind: Exclude<Kind, "stone">,
  model: string | undefined,
  reference: Reference,
): Figures {
  const { model: first, ...estimates }: { readonly model?: string } & Partial<Figures> =
    reference[kind];
  const models: Readonly<Partial<Record<Kind, Readonly<Partial<Record<string, Partial<Figures>>>>>>> =
    PROJECTILE_MODELS;
  const read = models[kind];
  return {
    ...Object.fromEntries(
      Object.entries(PROJECTILE_BANDS[kind]).map(([name, figure]) => [name, publishedSize(figure)]),
    ),
    ...estimates,
    ...read?.[first ?? ""],
    ...read?.[model ?? ""],
  } as Figures;
}

function ballOf<K extends CastKind>(
  kind: K,
  params: AutoMovieArchetypeProjectile.IBallPartParams<K>,
  reference: Reference,
): Projectile {
  const figures: Figures = figuresOf(kind, params.model, reference);
  const { diameter, mass } = figures;
  const { fuzeRadius: radius = figures.fuzeRadius, length = figures.length } = params;
  const { size, kg } = ownSizes({ diameter, mass }, params, [
    params.fuzeRadius,
    params.length,
    params.matter,
  ]);
  return {
    ...projectileBall(
      kind,
      size.diameter,
      radius !== undefined && length !== undefined ? { radius, length } : undefined,
      params.matter === undefined ? BALLS[kind] : { matter: params.matter },
    ),
    kg,
  };
}

/** A stone is as large as its mass asks, or as heavy as its stated size. */
function stoneOf(params: AutoMovieArchetypeProjectile.IStonePartParams): Projectile {
  const { mass, gravity: published } = PROJECTILE_BANDS.stone;
  const gravity: number = params.gravity ?? publishedSize(published!);
  const kg: number = params.kg ?? publishedSize(mass!);
  return {
    ...projectileBall(
      "stone",
      params.diameter ?? solidBallDiameter<string>(kg, gravity),
      undefined,
      { matter: "stone", kgPerM3: 1000 * gravity },
    ),
    kg: params.diameter === undefined ? kg : params.kg,
  };
}

function shaftOf<K extends ShaftKind>(
  kind: K,
  params: AutoMovieArchetypeProjectile.IShaftPartParams<K>,
  reference: Reference,
): Projectile {
  const figures: Figures = figuresOf(kind, params.model, reference);
  const { length, diameter, pinch, mass } = figures;
  const { head = figures.head, headWidth = figures.headWidth, fletching } = params;
  const { size, kg } = ownSizes({ length, diameter, mass }, params, [
    params.head,
    params.headWidth,
    params.matter,
    fletching,
  ]);
  const count: number = fletching?.count ?? PROJECTILE_SHAFTS[kind].vanes;
  return {
    ...(fletching === undefined ? {} : {
      counts: { count: { count, least: 0, reason: "The shaft can be bare." } },
    }),
    ...projectileShaft(
      { ...size, pinch: params.pinch ?? pinch },
      head !== undefined && headWidth !== undefined
        ? { length: head, width: headWidth, kg: params.headKg }
        : undefined,
      fletching && { ...fletching, count: builtCount(count, 0) },
      params.matter,
    ),
    kg,
  };
}

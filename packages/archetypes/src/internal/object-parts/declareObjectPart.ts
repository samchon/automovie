import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { asPartUse } from "../part-templates/asPartUse";
import type { IObjectPart } from "./IObjectPart";
import { MATTER_DENSITIES } from "./MATTER_DENSITIES";
import { MATTER_LOOKS } from "./MATTER_LOOKS";
import { OBJECT_TURNS } from "./OBJECT_TURNS";

/**
 * Declare an object from pieces, moving groups and supplied parts in one set of coordinates.
 *
 * A moving group is an empty frame whose joint ports have the same place on both sides, so
 * what it carries keeps the object's coordinates and nothing has to be converted.
 */
export function declareObjectPart(input: IObjectPart): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref(OBJECT, "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const frames: Record<string, IFrame> = {
    [OBJECT]: { ports: { base: portOf({}) }, sites: {} },
  };
  const moves = Object.entries(input.moves ?? {});
  for (const [name, move] of moves)
    frames[frameOf(name)] = { ports: { base: portOf(move) }, sites: {} };
  const carry = (name: string, placed: IObjectPart.IPlaced): IAutoMoviePartRef => {
    const owner: string = frameOf(placed.on);
    // An unknown carrier stays in the reference, and the compiler names it.
    if (frames[owner] !== undefined) frames[owner].ports[name] = portOf(placed);
    return AutoMovieArchetypePart.ref(owner, name);
  };

  for (const [name, move] of moves) {
    const from: IAutoMoviePartRef = carry(`joint:${name}`, move);
    joins[name] = {
      type: move.type,
      from,
      to: AutoMovieArchetypePart.ref(frameOf(name), "base"),
      range: move.range,
      ...(move.home !== undefined ? { home: move.home } : {}),
      ...(move.drive !== undefined ? { drive: move.drive } : {}),
    };
    controls[name] = { joint: name };
  }
  for (const [name, piece] of Object.entries(input.pieces)) {
    uses[name] = AutoMovieArchetypePart.use(leafOf(piece, input.kg !== undefined));
    joins[`${name}Mount`] = AutoMovieArchetypePart.fixed(
      carry(`piece:${name}`, piece),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  }
  for (const [name, component] of Object.entries(input.components ?? {})) {
    uses[name] = asPartUse(component.part);
    joins[`${name}Mount`] = AutoMovieArchetypePart.fixed(
      carry(`component:${name}`, component),
      AutoMovieArchetypePart.ref(name, "base"),
    );
    for (const [key, own] of Object.entries(component.sites ?? {}))
      sites[key] = AutoMovieArchetypePart.ref(name, own);
    for (const [key, own] of Object.entries(component.controls ?? {}))
      controls[key] = AutoMovieArchetypePart.ref(name, own);
    for (const [key, own] of Object.entries(component.ports ?? {}))
      ports[key] = AutoMovieArchetypePart.ref(name, own);
    for (const [key, own] of Object.entries(component.bands ?? {}))
      bands[key] = AutoMovieArchetypePart.ref(name, own);
  }
  // The frame of a hinge has the hinge's own axis, so the two axes never part.
  for (const [name, band] of Object.entries(input.bands ?? {}))
    bands[name] = {
      at: AutoMovieArchetypePart.ref(frameOf(band.on), "base"),
      axis: { joint: band.on },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius: band.radius,
      interval: band.interval,
      material: band.matter,
    };
  for (const [name, port] of Object.entries(input.ports ?? {}))
    ports[name] = carry(name, port);
  for (const [name, site] of Object.entries(input.sites ?? {})) {
    const owner: string = frameOf(site.on);
    if (frames[owner] !== undefined) frames[owner].sites[name] = siteOf(site);
    sites[name] = AutoMovieArchetypePart.ref(owner, name);
  }
  for (const { id } of input.rig?.channels ?? []) controls[id] = { channel: id };
  for (const [name, frame] of Object.entries(frames))
    uses[name] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(frame.ports, frame.sites),
    );

  return AutoMovieArchetypePart.assemble({
    base: OBJECT,
    uses,
    joins,
    ports,
    controls,
    sites,
    ...(Object.keys(bands).length > 0 ? { bands } : {}),
    ...(input.kg !== undefined ? { totalKg: input.kg } : {}),
    ...(input.rig !== undefined ? { rig: input.rig } : {}),
    ...(input.outputs !== undefined ? { outputs: input.outputs } : {}),
  });
}

/** The use that carries everything that stands still. */
const OBJECT = "object";

interface IFrame {
  readonly ports: Record<string, IAutoMoviePartPort>;
  readonly sites: Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>
  >;
}

function frameOf(move: string | undefined): string {
  return move === undefined ? OBJECT : `${move}Frame`;
}

function placeOf(
  placed: IObjectPart.IPlaced,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrame, string> {
  return {
    xyz: placed.at ?? [0, 0, 0],
    xyzw: placed.turn ?? OBJECT_TURNS.IDENTITY,
  };
}

function portOf(placed: IObjectPart.IPlaced): IAutoMoviePartPort {
  return { frame: placeOf(placed), accepts: "both" };
}

function siteOf(
  site: IObjectPart.ISite,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string> {
  return {
    frame: placeOf(site),
    surface: site.surface,
    ...(site.width !== undefined ? { width: site.width } : {}),
    ...(site.depth !== undefined ? { depth: site.depth } : {}),
    ...(site.height !== undefined ? { height: site.height } : {}),
    ...(site.holds !== undefined ? { holds: site.holds } : {}),
    ...(site.matter !== undefined ? { material: site.matter } : {}),
  };
}

function leafOf(piece: IObjectPart.IPiece, weighed: boolean): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: piece.shape,
      material: piece.matter,
      weight: weightOf(piece, weighed),
      ...lookOf(piece),
    },
    ports: { base: portOf({}) },
    ...(piece.drawing !== undefined ? { drawing: piece.drawing } : {}),
  });
}

/** What the piece states of its look, with the color and the roughness of its matter elsewhere. */
function lookOf(
  piece: IObjectPart.IPiece,
): Pick<IAutoMoviePartLeaf.IElement, "color" | "roughness" | "opacity"> {
  const { color, roughness } = MATTER_LOOKS[piece.matter];
  return {
    color: piece.color ?? color,
    roughness: piece.roughness ?? roughness,
    ...(piece.opacity !== undefined ? { opacity: piece.opacity } : {}),
  };
}

function weightOf(
  piece: IObjectPart.IPiece,
  weighed: boolean,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string> {
  if (piece.drawn) return { type: "drawing" };
  if (piece.kg !== undefined) return { type: "measured", kg: piece.kg };
  const density: number = piece.kgPerM3 ?? MATTER_DENSITIES[piece.matter];
  return weighed
    ? { type: "allocated", share: scaled(density, piece.volume) }
    : { type: "density", kgPerM3: density };
}

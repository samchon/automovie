import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { contentsOf } from "../vessel-contents/contentsOf";
import { FEEDING_BOTTLE_BUILD } from "./FEEDING_BOTTLE_BUILD";
import { FEEDING_BOTTLE_COLORS } from "./FEEDING_BOTTLE_COLORS";
import { FEEDING_BOTTLE_UNITS } from "./FEEDING_BOTTLE_UNITS";

/** A hollow round plastic bottle, with milk in it or empty, under a hollow teat. */
export function createFeedingBottleArchetype(
  params: AutoMovieArchetypeFeedingBottle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFeedingBottle.Affordance,
  Dimension
> {
  const { location, id, detail, build: made, colors: chosen, milk, ...fixed } = params;
  // Only zero denotes an empty bottle. A negative share still reaches the fill checks.
  const level = milk?.level ?? 0;
  const filled = larger<never>(
    { operator: ">", left: level, right: 0 },
    { operator: ">", left: 0, right: level },
  );
  const build = { ...FEEDING_BOTTLE_BUILD, ...made };
  const colors = { ...FEEDING_BOTTLE_COLORS, ...chosen };
  const { wall, neck, teat } = build;
  const height = quantity<Dimension>("height");
  const diameter = quantity<Dimension>("diameter");
  const teatLength = quantity<Dimension>("teatLength");
  const mass = quantity<Dimension>("mass");
  const teatMass = quantity<Dimension>("teatMass");
  const barrel = difference<Dimension>(height, teatLength);
  const outer = scaled<Dimension>(0.5, diameter);
  const inner = difference<Dimension>(outer, wall);
  const teatRadius = scaled<Dimension>(
    0.5,
    quantity<Dimension>("teatDiameter"),
  );
  const mouth = scaled(neck, teatRadius);
  const rest = difference<Dimension>(mass, teatMass);
  const hollow = difference<Dimension>(barrel, scaled<never>(4, wall));
  const contents =
    milk === undefined
      ? null
      : contentsOf<Dimension>({
          id: "milkRoom",
          shape: { type: "cylinder", radius: inner, height: hollow },
          color: colors.milk,
          on: { part: "barrel", align: { y: "min" }, offset: { y: scaled<never>(2, wall) } },
          share: milk.level,
          mass: quantity<Dimension>("milkMass"),
        });
  const span = authoredLimit<Dimension>(
    "m",
    "Measured span of the assembled bottle.",
  );
  const vessel = (contents: ReturnType<typeof contentsOf<Dimension>> | null): Pick<
    IAutoMovieModelDeclaration<AutoMovieArchetypeFeedingBottle.Affordance, Dimension>,
    "parts" | "connections" | "outputs" | "rig"
  > & { physics: NonNullable<IAutoMovieModelDeclaration<string, Dimension>["physics"]> } => ({
    parts: [
      {
        id: "barrel",
        shape: {
          type: "tube",
          // Flat below, dished above, and a shoulder that leaves the mouth.
          stations: [
            { y: 0, outer, inner: 0 },
            { y: wall, outer, inner: 0 },
            { y: scaled<never>(2, wall), outer, inner },
            { y: difference(barrel, scaled<never>(2, wall)), outer, inner },
            { y: difference(barrel, wall), outer, inner: mouth },
            { y: barrel, outer, inner: mouth },
          ],
        },
        color: colors.barrel,
        roughness: 0.8,
        opacity: build.barrelOpacity,
        mass:
          contents === null
            ? rest
            : difference(rest, quantity<Dimension>("milkMass")),
      },
      ...(contents?.parts ?? []).map((part) => ({ roughness: 0.8, ...part })),
      {
        id: "teat",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: teatRadius, inner: scaled(teat.bore, teatRadius) },
            {
              y: scaled(teat.flange, teatLength),
              outer: teatRadius,
              inner: scaled(teat.bore, teatRadius),
            },
            {
              y: teatLength,
              outer: scaled(teat.tip, teatRadius),
              inner: scaled(teat.hole, teatRadius),
            },
          ],
        },
        color: colors.teat,
        roughness: 0.8,
        mass: teatMass,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "barrel", align: { y: "min" } } },
      ...(contents?.connections ?? []),
      {
        parent: { part: "barrel", align: { y: "max" } },
        child: { part: "teat", align: { y: "min" } },
      },
    ],
    ...(contents === null ? {} : { outputs: contents.outputs, rig: contents.rig }),
    physics: {
      mass:
        contents === null
          ? mass
          : difference(mass, quantity<Dimension>("milkMass")),
      material: "plastic",
    },
  });
  const empty = vessel(null);
  const count = { name: "bottle", value: 1, least: 1, reason: "One vessel contains the fill." };
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeFeedingBottle.Affordance, Dimension> = {
    type: "model",
    id: id ?? "feedingBottle",
    location,
    name: "a feeding bottle",
    draw: {
      family: "feedingBottle",
      units: FEEDING_BOTTLE_UNITS,
      seed,
      fixed,
      clauses: [{
        enabled: filled,
        fixed: { milkMass: milk?.mass },
        limits: { milkMass: { ...span, unit: "kg", source: "The bottle holds some milk." } },
        constraints: [{
          terms: { mass: 1, teatMass: -1, milkMass: -1 },
          minimum: 0,
          reason: "The milk leaves positive barrel mass.",
        }],
      }],
      limits: {
        height: span,
        diameter: span,
        teatLength: { ...span, maximum: "height", open: "both", source: "The grip needs positive barrel length." },
        teatDiameter: { ...span, maximum: "diameter", source: "The teat sits entirely on the barrel." },
        mass: { ...span, unit: "kg", source: "Loaded bottle on the scale." },
        teatMass: { ...span, maximum: "mass", open: "both", unit: "kg", source: "The teat leaves positive barrel mass." },
      },
      constraints: [
        {
          terms: { height: 1, teatLength: -1 },
          minimum: scaled<never>(4, wall),
          reason: "A hollow lies between the barrel's bottom and its shoulder.",
        },
        {
          terms: { diameter: 0.5 },
          minimum: scaled<never>(2, wall),
          reason: "A hollow lies between the barrel's walls.",
        },
      ],
    },
    ...(contents === null
      ? empty
      : {
          parts: [],
          physics: null,
          groups: [
            { index: "bottle", count, enabled: difference<never>(1, filled), atFirst: empty },
            { index: "bottle", count, enabled: filled, atFirst: vessel(contents) },
          ],
        }),
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "barrel",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: diameter,
        length: barrel,
      },
      {
        id: "teat",
        at: { part: "teat", align: { y: "max" } },
      },
    ]),
  };
  if (detail !== "high") return model;
  // The first two tube stations enclose one solid disc in barrel coordinates.
  // Above it the separate sectors carry the milk cavity and shoulder.
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [
      {
        part: { path: ["barrel"], feature: 0 },
        form: AutoMovieArchetypeSketch.revolve<Dimension>([
          { x: inner, y: 0 },
          { x: difference(outer, scaled<never>(0.25, wall)), y: scaled<never>(0.4, wall) },
          { x: outer, y: wall },
        ]),
      },
    ],
  });
}

type Dimension = AutoMovieArchetypeFeedingBottle.Dimension;

import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { PARALLEL_BARS_BANDS } from "./PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_UNITS } from "./PARALLEL_BARS_UNITS";
import { declareParallelBars } from "./declareParallelBars";

type Dimension = AutoMovieArchetypeParallelBars.Dimension;

/** Authored side of a girder and length of a foot, in post radii, where none is stated. */
const GIRDER_RADII: number = 2.4;
const FOOT_RADII: number = 6;

/** Declare gymnastics' parallel bars or a gym's dip station. */
export function createParallelBarsArchetype(
  params: AutoMovieArchetypeParallelBars.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeParallelBars.Affordance, Dimension> {
  const { id, location, kind, ...fixed } = params;
  const stated: Readonly<Partial<Record<Dimension, number>>> = fixed;
  const dips = kind === "dipStation";
  const measured = "Measured assembly dimension.";
  const upright = quantity<Dimension>("upright");
  return declareParallelBars({
    family: "parallelBars",
    units: PARALLEL_BARS_UNITS,
    seed,
    fixed: stated,
    limits: authoredLimits<Dimension>(PARALLEL_BARS_UNITS, {
      upright: measured, spacing: measured, mass: "Weighed apparatus.",
      ...(stated.girder === undefined ? {} : { girder: measured }),
      ...(dips
        ? {
            length: measured, diameter: measured, height: measured, posts: measured,
            ...(stated.foot === undefined ? {} : { foot: measured }),
          }
        : {}),
    }),
    laws: {
      ...(stated.girder === undefined ? { girder: scaled(GIRDER_RADII, upright) } : {}),
      ...(dips
        ? {
            rise: scaled(1, quantity<Dimension>("diameter")),
            ...(stated.foot === undefined ? { foot: scaled(FOOT_RADII, upright) } : {}),
          }
        // The norm measures the rail's upper edge.
        : { height: difference(quantity<Dimension>("top"), scaled(0.5, quantity<Dimension>("rise"))) }),
    },
    // @todo Waits for geometry's relation between parts: rails and posts kept apart
    // by, posts that lie under their rail and stand on their girder, rails above the
    // base. It replaces these inequalities.
    constraints: [
      { terms: { spacing: 1, diameter: -1 }, minimum: 0, reason: "Rails must not overlap." },
      { terms: { spacing: 1, girder: -1 }, minimum: 0, reason: "The two girders must fit across the frame." },
      { terms: { girder: 1, upright: -2 }, minimum: 0, reason: "A post stands wholly on its girder." },
      { terms: { posts: 1, upright: -2 }, minimum: 0, reason: "Separate the front and rear columns." },
      { terms: { posts: 1, upright: 2, length: -1 }, maximum: 0, reason: "Columns must fit under the rail." },
      { terms: { height: 2, rise: -1, girder: -2 }, minimum: 0, reason: "Rails must clear the base." },
    ],
    choices: {
      kind: {
        value: kind,
        options: {
          dipStation: { bands: PARALLEL_BARS_BANDS.dipStation },
          parallelBars: statedOrPublished<Dimension>(PARALLEL_BARS_BANDS.parallelBars, PARALLEL_BARS_UNITS, stated),
        },
      },
    },
  }, params);
}

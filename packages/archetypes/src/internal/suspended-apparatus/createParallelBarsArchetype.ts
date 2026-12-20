import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { PARALLEL_BARS_BANDS } from "./PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_UNITS } from "./PARALLEL_BARS_UNITS";
import { declareParallelBars } from "./declareParallelBars";

/** Declare gymnastics' parallel bars or a gym's dip station. */
export function createParallelBarsArchetype(
  params: AutoMovieArchetypeParallelBars.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeParallelBars.Affordance,
  AutoMovieArchetypeParallelBars.Dimension
> {
  const size = {
    required: true, unit: "m", minimum: 0, maximum: null, open: "minimum", source: "Measured assembly dimension.",
  } as const;
  return declareParallelBars({
    family: "parallelBars",
    units: PARALLEL_BARS_UNITS,
    seed,
    fixed: {
      upright: params.upright, spacing: params.spacing, mass: params.mass,
      ...(params.kind === "dipStation" ? {
        diameter: params.diameter, length: params.length, height: params.height, posts: params.posts,
      } : {}),
    },
    limits: {
      upright: size, spacing: size,
      mass: { ...size, unit: "kg", source: "Weighed apparatus." },
      ...(params.kind === "dipStation" ? { length: size, diameter: size, height: size, posts: size } : {}),
    },
    laws: params.kind === "parallelBars" ? {
      height: { operator: "-", left: { dimension: "top" }, right: { operator: "*", left: 0.5, right: { dimension: "rise" } } },
    } : {
      rise: { operator: "*", left: 1, right: { dimension: "diameter" } },
    },
    constraints: [
      { terms: { spacing: 1, diameter: -1 }, minimum: 0, reason: "Rails must not overlap." },
      { terms: { spacing: 1, upright: -2 }, minimum: 0, reason: "Columns must fit across the frame." },
      { terms: { posts: 1, upright: -2 }, minimum: 0, reason: "Separate the front and rear columns." },
      { terms: { posts: 1, upright: 2, length: -1 }, maximum: 0, reason: "Columns must fit under the rail." },
      { terms: { height: 2, rise: -1 }, minimum: 0, reason: "Rails must clear the floor." },
    ],
    choices: {
      kind: {
        value: params.kind,
        options: {
          dipStation: { bands: PARALLEL_BARS_BANDS.dipStation },
          parallelBars: { bands: PARALLEL_BARS_BANDS.parallelBars },
        },
      },
    },
  }, params);
}

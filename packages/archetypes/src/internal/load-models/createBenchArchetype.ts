import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { BENCH_BANDS } from "./BENCH_BANDS";
import { BENCH_UNITS } from "./BENCH_UNITS";
import { createAdjustableBench } from "./createAdjustableBench";
import { declareBench } from "./declareBench";

/** Declare a weight bench of either kind. */
export function createBenchArchetype(
  params: AutoMovieArchetypeBench.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  if (params.kind === "adjustable") return createAdjustableBench(params, seed);
  const { length, width, height, mass, leg, pad, inset, seat } = params;
  const measured = {
    minimum: 0, maximum: null, open: "minimum", required: true, unit: "m",
    source: "Measured flat bench dimensions.",
  } as const;
  return declareBench({
    family: "bench",
    units: BENCH_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { length, width, height, mass, leg, pad, inset, seat },
    limits: {
      length: measured,
      mass: { ...measured, unit: "kg", source: "Weighed bench." },
      leg: measured,
      pad: { ...measured, maximum: "height", open: "both" },
      inset: { minimum: "leg", maximum: null, required: true, unit: "m", source: "Keep the foot under the pad." },
      seat: { ...measured, maximum: "length" },
    },
    // @todo Waits for geometry's relation between parts: the legs stand apart and
    // wholly under the pad. It replaces these inequalities and the bound by `leg`.
    constraints: [
      { terms: { leg: 4, width: -1 }, maximum: 0, reason: "Two legs fit across the pad." },
      { terms: { inset: 2, leg: 2, length: -1 }, maximum: 0, reason: "The front and rear feet must not overlap." },
    ],
    choices: {
      kind: {
        value: params.kind,
        options: {
          flat: statedOrPublished<AutoMovieArchetypeBench.Dimension>(BENCH_BANDS.flat, BENCH_UNITS, { width, height }),
        },
      },
    },
  }, params);
}

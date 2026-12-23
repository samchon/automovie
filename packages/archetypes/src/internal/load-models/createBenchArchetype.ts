import { BENCH_IPF } from "./BENCH_IPF";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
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
      length: { required: true, minimum: 1.22, maximum: null, unit: "m", source: BENCH_IPF },
      mass: { ...measured, unit: "kg", source: "Weighed bench." },
      leg: measured,
      pad: { ...measured, maximum: "height", open: "both" },
      inset: { minimum: "leg", maximum: null, required: true, unit: "m", source: "Keep the foot under the pad." },
      seat: { ...measured, maximum: "length" },
    },
    constraints: [
      { terms: { leg: 4, width: -1 }, maximum: 0, reason: "Two legs fit across the pad." },
      { terms: { inset: 2, leg: 2, length: -1 }, maximum: 0, reason: "The front and rear feet must not overlap." },
    ],
    choices: {
      kind: {
        value: params.kind,
        options: { flat: { bands: BENCH_BANDS.flat } },
      },
    },
  }, params);
}

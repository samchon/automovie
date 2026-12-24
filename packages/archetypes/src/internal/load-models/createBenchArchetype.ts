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
  if ("back" in params) return createAdjustableBench(params, seed);
  const { length, width, height, mass, leg, pad, inset, seat } = params;
  const published = statedOrPublished<AutoMovieArchetypeBench.Dimension>(
    BENCH_BANDS.flat,
    BENCH_UNITS,
    { width, height },
  );
  const measured = {
    minimum: 0,
    maximum: null,
    open: "minimum",
    required: true,
    unit: "m",
    source: "Measured flat bench dimensions.",
  } as const;
  return declareBench(
    {
      family: "bench",
      units: BENCH_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: { length, width, height, mass, leg, pad, inset, seat },
      bands: published.bands,
      limits: {
        ...published.limits,
        length: measured,
        mass: { ...measured, unit: "kg", source: "Weighed bench." },
        leg: measured,
        pad: { ...measured, maximum: "height", open: "both" },
        inset: {
          ...measured,
          source: "The feet stand in from both ends of the pad.",
        },
        seat: { ...measured, maximum: "length" },
      },
    },
    params,
  );
}

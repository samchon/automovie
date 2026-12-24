import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { BENCH_BANDS } from "./BENCH_BANDS";
import { BENCH_UNITS } from "./BENCH_UNITS";
import { createAdjustableBench } from "./createAdjustableBench";
import { declareBench } from "./declareBench";

/** Declare a weight bench: one with a back pad of its own is adjustable. */
export function createBenchArchetype(
  params: AutoMovieArchetypeBench.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  if ("back" in params) return createAdjustableBench(params, seed);
  const { length, width, height, mass, leg, pad, inset, seat } = params;
  return declareBench(
    {
      family: "bench",
      units: BENCH_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: { length, width, height, mass, leg, pad, inset, seat },
      bands: BENCH_BANDS.flat,
      limits: {
        ...authoredLimits<AutoMovieArchetypeBench.Dimension>(BENCH_UNITS, {
          length: "The pad has a length.",
          width: "The pad has a width.",
          height: "The pad lies over the floor.",
          mass: "The bench has a weight.",
          leg: "A leg is a round bar.",
          inset: "The feet stand in from both ends of the pad.",
        }),
        pad: {
          ...authoredLimit<AutoMovieArchetypeBench.Dimension>("m", "The pad lies on its legs."), maximum: "height", open: "both",
        },
        seat: { ...authoredLimit<AutoMovieArchetypeBench.Dimension>("m", "The seat is a part of the pad."), maximum: "length" },
      },
    },
    params,
  );
}

import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { polynomialThroughReads } from "../../internal/prepared-tracks/polynomialThroughReads";
import type { IPrepareHumanAdaptiveKnotsKnots } from "../../internal/posture-curves/IPrepareHumanAdaptiveKnotsKnots";
import { prepareHumanAdaptiveKnots } from "../../internal/posture-curves/prepareHumanAdaptiveKnots";

/* Bake the rested root, preserving its exact authored and rotation keys. */
export function prepareHumanPoseSupportCurve(
  stops: readonly number[],
  keys: readonly number[],
  evaluate: (t: number) => IAutoMovieVector3,
): IAutoMovieMotionHumanPreparedCurve {
  const times: number[] = [stops[0]!];
  const coefficients: number[] = [];
  const degree = 5 as const;
  for (let i: number = 1; i < stops.length; ++i) {
    const start: number = stops[i - 1]!;
    const end: number = stops[i]!;
    const fitted: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
      start,
      end,
      requiredTimes: keys,
      // The lowest collider can change inside a short interval. Fit its
      // continuous envelope to the spatial bound even there.
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
      },
      evaluate: (t: number): readonly number[] => {
        const { x, y, z }: IAutoMovieVector3 = evaluate(t);
        return [x, y, z];
      },
    });
    for (let j: number = 1; j < fitted.times.length; ++j) {
      const from: number = fitted.times[j - 1]!;
      const to: number = fitted.times[j]!;
      const span: number = to - from;
      const reads: readonly (readonly number[])[] = Array.from(
        { length: degree + 1 },
        (_: unknown, k: number): readonly number[] =>
          fitted.trajectory.position(
            k === degree ? to : from + (span * k) / degree,
          ),
      );
      for (let axis: number = 0; axis < 3; ++axis)
        coefficients.push(
          ...polynomialThroughReads(
            reads.map((row: readonly number[]): number => row[axis]!),
            span,
          ),
        );
      times.push(to);
    }
  }
  return { times, width: 3, degree, coefficients };
}

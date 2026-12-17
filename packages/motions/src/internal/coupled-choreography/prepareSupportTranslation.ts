import type {
  IAutoMovieMotionHumanPreparedCurve,
} from "@automovie/interface";

import { PREPARE_HUMAN_SEEDED_KNOTS_ROUNDING as ROUNDING } from "../posture-curves/PREPARE_HUMAN_SEEDED_KNOTS_ROUNDING";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { supportWalkEnvelope } from "./supportWalkEnvelope";

/**
 * Keep the helped person's horizontal progression. All three bodies share
 * its displacement and the lowest of their reachable vertical limits.
 * Rebase the resulting polynomial once per participant, without retaining
 * body, solver or pending action state.
 */
export function prepareSupportTranslation(
  roots: readonly IAutoMovieMotionHumanPreparedCurve[],
): IAutoMovieMotionHumanPreparedCurve {
  const base = roots[0]!;
  const start = base.times[0]!;
  const end = base.times.at(-1)!;
  const tolerance = ROUNDING *
    Math.max(Math.abs(start), Math.abs(end), end - start);
  const heights = supportWalkEnvelope(roots);
  const times = unique([
    ...base.times,
    ...heights.map((segment) => segment.start),
  ]);
  const coefficients: number[] = [];
  const origin = prepareReadPreparedVector(base)(start);
  const width = base.degree + 1;
  let segment = 0;
  let piece = 0;
  for (let i = 0; i < times.length - 1; ++i) {
    const t = times[i]!;
    while (
      segment + 1 < base.times.length - 1 &&
      base.times[segment +
      1]! <= t + tolerance
    )
      ++segment;
    while (
      piece + 1 < heights.length &&
      heights[piece +
      1]!.start <= t + tolerance
    )
      ++piece;
    const shift = t - base.times[segment]!;
    const at = segment * width * 3;
    horizontal(at, shift, origin.x);
    const height = heights[piece]!;
    const dt = t - height.start;
    const a = height.acceleration;
    coefficients.push(
      height.height + dt * (height.speed + dt * a / 2),
      height.speed + dt * a,
      a / 2,
      0,
      0,
      0,
    );
    horizontal(at + 2 * width, shift, origin.z);
  }
  return {
    times: times.map((t) => t - start),
    degree: 5,
    width: 3,
    coefficients,
  };

  function unique(list: number[]): number[] {
    const sorted = list.sort((a, b) => a - b);
    const kept: number[] = [start];
    for (const time of sorted)
      if (time - kept.at(-1)! > tolerance && end - time > tolerance)
        kept.push(time);
    kept.push(end);
    return kept;
  }

  function horizontal(at: number, shift: number, initial: number): void {
    // Horner translation p(x+h) in increasing powers of x.
    const values = Array.from({ length: 6 }, (_, j) =>
      j < width ? base.coefficients[at + j]! : 0,
    );
    for (let i = 4; i >= 0; --i)
      for (let j = i; j < 5; ++j) values[j]! += shift * values[j + 1]!;
    values[0]! -= initial;
    coefficients.push(...values);
  }
}

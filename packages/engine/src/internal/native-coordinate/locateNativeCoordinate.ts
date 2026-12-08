import type {
  IAutoMovieLoftViewRead,
  IAutoMovieNativeCoordinate,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../loft/AutoMovieEngineLoftAdmissionError";
import { point } from "../loft/engineLoftSectionNative/point";

/**
 * Locate the phase on one half of a native section whose coordinate
 * `component` reaches `target`, by bisection over that monotone half, and
 * refuse a target outside its reach or a residual above the binary64
 * allowance of the section's extents.
 */
export function locateNativeCoordinate(
  inputs: IAutoMovieLoftViewRead.IValues,
  component: 0 | 1,
  half: 1 | -1,
  target: number,
): IAutoMovieNativeCoordinate.IResult {
  const read: (phase: number) => [number, number] = point(inputs);
  let lo: number =
    component === 1
      ? half === 1
        ? -Math.PI / 2
        : Math.PI / 2
      : half === 1
        ? 0
        : Math.PI;
  let hi: number = lo + Math.PI;
  const first: [number, number] = read(lo);
  const last: [number, number] = read(hi);
  if (
    target < Math.min(first[component], last[component]) ||
    target > Math.max(first[component], last[component])
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      "Native coordinate target is outside the selected original half's reach.",
    );
  const rising: boolean = last[component] > first[component];
  if (first[component] === last[component])
    AutoMovieEngineLoftAdmissionError.refuse(
      "Native coordinate half has no monotone nonzero reach.",
    );
  let best: IAutoMovieNativeCoordinate.IResult =
    Math.abs(first[component] - target) <= Math.abs(last[component] - target)
      ? {
          phase: lo,
          point: first,
          residual: first[component] - target,
          iterations: 0,
        }
      : {
          phase: hi,
          point: last,
          residual: last[component] - target,
          iterations: 0,
        };
  if (best.residual === 0) return best;
  let iterations: number = 0;
  for (; iterations < 64; ) {
    const phase: number = (lo + hi) / 2;
    if (phase === lo || phase === hi) break;
    const sample: [number, number] = read(phase);
    iterations++;
    const residual: number = sample[component] - target;
    if (Math.abs(residual) < Math.abs(best.residual))
      best = { phase, point: sample, residual, iterations };
    if (residual === 0) break;
    if (sample[component] < target === rising) lo = phase;
    else hi = phase;
  }
  best.iterations = iterations;
  const allowance: number =
    32 *
    Number.EPSILON *
    Math.max(1, Math.abs(target), ...inputs.extents.map(Math.abs));
  if (Math.abs(best.residual) > allowance)
    AutoMovieEngineLoftAdmissionError.refuse(
      "Native coordinate inverse has no admitted original-point residual.",
    );
  return best;
}

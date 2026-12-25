import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieNativeCoordinate } from "../../geometry/construction/IAutoMovieNativeCoordinate";
import type { IAutoMovieLoftViewRead } from "../../geometry/loft/IAutoMovieLoftViewRead";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { point } from "../loft/engineLoftSectionNative/point";
import type { IFoldedRootSearch } from "../numeric-search/bracketedSearch/IFoldedRootSearch";
import { foldRootSearch } from "../numeric-search/bracketedSearch/foldRootSearch";

/**
 * Locate the phase on one half of a native section whose coordinate
 * `component` reaches `target`, by a bracketed search over that monotone half,
 * and refuse a target outside its reach or a residual above the binary64
 * allowance of the section's extents.
 */
export function locateNativeCoordinate(
  inputs: IAutoMovieLoftViewRead.IValues,
  component: 0 | 1,
  half: 1 | -1,
  target: number,
): IAutoMovieResult<
  IAutoMovieNativeCoordinate.IResult,
  IAutoMovieGeometryError,
  IAutoMovieNativeCoordinate.IResult | null
> {
  const preparation = point(inputs);
  if (!preparation.success) return preparation;
  const read = preparation.value;
  const lo: number =
    component === 1
      ? half === 1
        ? -Math.PI / 2
        : Math.PI / 2
      : half === 1
        ? 0
        : Math.PI;
  const hi: number = lo + Math.PI;
  const first = read(lo);
  if (!first.success) return first;
  const last = read(hi);
  const firstCoordinate = first.value[component];
  let best: IAutoMovieNativeCoordinate.IResult = {
    phase: lo,
    point: first.value,
    residual: firstCoordinate - target,
    iterations: 0,
  };
  if (!last.success) return { ...last, value: best };
  const lastCoordinate = last.value[component];
  const lastResidual = lastCoordinate - target;
  if (Math.abs(lastResidual) < Math.abs(best.residual))
    best =
      { phase: hi, point: last.value, residual: lastResidual, iterations: 0 };
  function refusal(reason: string) {
    return {
      ...refuseGeometry("surface", reason, { path: "$input.target", value: target }),
      value: best,
    };
  }
  if (
    !Number.isFinite(target) ||
    target < Math.min(firstCoordinate, lastCoordinate) ||
    target > Math.max(firstCoordinate, lastCoordinate)
  )
    return refusal("Native coordinate target is outside the selected original half's reach.");
  if (firstCoordinate === lastCoordinate)
    return refusal("Native coordinate half has no monotone nonzero reach.");
  if (best.residual === 0) return { success: true, value: best };
  let iterations: number = 0;
  type Refusal = Extract<ReturnType<typeof read>, { success: false }> | null;
  const { carried: refused }: IFoldedRootSearch<Refusal> =
    foldRootSearch<Refusal>(
      (phase: number): readonly [number | null, Refusal] => {
        if (phase === lo) return [firstCoordinate - target, null];
        if (phase === hi) return [lastResidual, null];
        const observed = read(phase);
        if (!observed.success) return [null, observed];
        iterations++;
        const residual: number = observed.value[component] - target;
        if (Math.abs(residual) < Math.abs(best.residual))
          best = { phase, point: observed.value, residual, iterations };
        return [residual, null];
      },
      null,
      lo,
      hi,
      Number.MIN_VALUE,
      64,
    );
  if (refused !== null) return { ...refused, value: best };
  best.iterations = iterations;
  const allowance: number =
    32 *
    Number.EPSILON *
    Math.max(1, Math.abs(target), ...inputs.extents.map(Math.abs));
  if (Math.abs(best.residual) > allowance)
    return refusal("Native coordinate inverse has no admitted original-point residual.");
  return { success: true, value: best };
}

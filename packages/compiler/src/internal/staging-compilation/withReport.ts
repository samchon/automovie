import type { IAutoMovieTolerance } from "@automovie/interface";

import type { AutoMovieCompilerStagingCompilation as Compilation } from "../../services/AutoMovieCompilerStagingCompilation";

/**
 * Normalize a staging request into canonical report-free form and canonicalize
 * `demand.tolerance` (dropping invariant `time` and non-relaxing components when
 * the staging's declared tolerance is known) so equivalent requests share one record.
 */
export function withReport<Input extends Pick<Compilation.IRequest, "demand">>(
  input: Input,
  baseTolerance?: IAutoMovieTolerance,
): Input {
  if (input.demand === undefined) return input;
  const { demand, ...source } = input;
  const { report: _report, tolerance, ...rest } = demand;
  let normalizedTolerance: Partial<IAutoMovieTolerance> | undefined;
  if (tolerance !== undefined) {
    const distance: number | undefined =
      tolerance.distance !== undefined &&
      (baseTolerance === undefined || tolerance.distance > baseTolerance.distance)
        ? tolerance.distance
        : undefined;
    const angle: number | undefined =
      tolerance.angle !== undefined &&
      (baseTolerance === undefined || tolerance.angle > baseTolerance.angle)
        ? tolerance.angle
        : undefined;
    if (distance !== undefined || angle !== undefined) {
      normalizedTolerance = {
        ...(distance !== undefined ? { distance } : {}),
        ...(angle !== undefined ? { angle } : {}),
      };
    }
  }
  const nextDemand = {
    ...rest,
    ...(normalizedTolerance !== undefined ? { tolerance: normalizedTolerance } : {}),
  };
  return {
    ...source,
    ...(Object.keys(nextDemand).length ? { demand: nextDemand } : {}),
  } as Input;
}

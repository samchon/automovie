import type { IAutoMovieVector3, IAutoMovieViolationAppendSink } from "@automovie/interface";

/** Reject non-finite authored coordinates before any direction or bounds query. */
export function validatePlantingVector(
  out: IAutoMovieViolationAppendSink,
  path: string,
  value: IAutoMovieVector3,
): void {
  for (const axis of ["x", "y", "z"] as const)
    if (!Number.isFinite(value[axis]))
      out.push("range", `${path}.${axis}`, `${axis} component must be finite`, value[axis]);
}

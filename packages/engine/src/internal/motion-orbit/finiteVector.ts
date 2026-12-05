import type { IAutoMovieVector3 } from "@automovie/interface";

/** Whether all prepared components fit in binary64. */
export function finiteVector(value: IAutoMovieVector3): boolean {
  return (
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    Number.isFinite(value.z)
  );
}

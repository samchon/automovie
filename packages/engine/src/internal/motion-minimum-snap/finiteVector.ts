import type { IAutoMovieVector3 } from "@automovie/interface";

/** Check that prepared arithmetic produced representable components. */
export function finiteVector(value: IAutoMovieVector3): boolean {
  return (
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    Number.isFinite(value.z)
  );
}

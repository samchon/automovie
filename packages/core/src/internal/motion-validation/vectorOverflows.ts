import type { IAutoMovieVector3 } from "@automovie/interface";

/** Whether prepared arithmetic overflowed a vector component. */
export function vectorOverflows(value: IAutoMovieVector3): boolean {
  return (
    Math.abs(value.x) === Infinity ||
    Math.abs(value.y) === Infinity ||
    Math.abs(value.z) === Infinity
  );
}

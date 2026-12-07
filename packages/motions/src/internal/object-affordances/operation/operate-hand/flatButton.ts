import type { IAutoMovieVector3 } from "@automovie/interface";

/** A flat button reads the actual heading for its forward direction. */
export function flatButton(normal: IAutoMovieVector3): boolean {
  return Math.hypot(normal.x, normal.z) < 1e-9;
}

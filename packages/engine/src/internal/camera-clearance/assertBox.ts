import type { IAutoMovieEvaluateCameraClearanceBox } from "@automovie/interface";

/**
 * Reject an inverted box.
 */
export function assertBox(
  box: IAutoMovieEvaluateCameraClearanceBox,
  path: string,
): void {
  if (box.min.x > box.max.x || box.min.y > box.max.y || box.min.z > box.max.z)
    throw new Error(`${path} minimum must not exceed maximum`);
}

import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAxialDepth } from "./prepareAxialDepth";

/** Signed depth of a world point along the camera viewing axis; behind the lens is negative. */
export function axialDepth(
  camera: IAutoMovieResolvedCamera,
  target: IAutoMovieVector3,
): number {
  return prepareAxialDepth(camera)(target);
}

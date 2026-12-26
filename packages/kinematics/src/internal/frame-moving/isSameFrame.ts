import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { sameContent } from "../frame-reading/sameContent";

/**
 * Whether two frames are read by the same rule from the same bodies.
 *
 * Each statement has a frame of its own, also where two name one place, so the objects tell
 * nothing.
 */
export function isSameFrame(
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
): boolean {
  return sameContent(a, b);
}

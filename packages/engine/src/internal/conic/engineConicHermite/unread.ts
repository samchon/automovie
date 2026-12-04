import type { IAutoMovieConicHermite } from "@automovie/interface";

/*
 * The refusal of an angle the patch's admitted inverse does not reach.
 */
export function unread(patch: IAutoMovieConicHermite.IPatch, angle: number): Error {
  return new Error(
    `G2 conic end spanning ${patch.angle} rad has no admitted ray at angle ${angle}`,
  );
}

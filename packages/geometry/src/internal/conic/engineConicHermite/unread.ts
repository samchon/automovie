import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";


/** Refusal of an angle the patch's inverse does not reach. */
export function unread(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): string {
  return `G2 conic end spanning ${patch.angle} rad has no admitted ray at angle ${angle}`;
}

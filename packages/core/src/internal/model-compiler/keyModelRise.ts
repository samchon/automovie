import type { IAutoMovieModelAnchor } from "@automovie/interface";

/**
 * The key of one standing point, so that anchors naming the same point share
 * its rise.
 */
export function keyModelRise({
  part,
  align,
}: IAutoMovieModelAnchor.IStand): string {
  return JSON.stringify([part, align?.x, align?.y, align?.z]);
}

import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Whether a rig has the links again that were left out of it. */
export function isWhole(
  { links, whole }: Pick<IAutoMovieResolvedRig, "links" | "whole">,
): boolean {
  return whole !== undefined && links.length === whole.links.length;
}

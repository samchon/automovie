import type { IAutoMoviePlantingBranch } from "@automovie/interface";

/** Length of a straight branch, metres. */
export function branchLength(
  { start, end }: Pick<IAutoMoviePlantingBranch, "start" | "end">,
): number {
  return Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
}

import type { IAutoMoviePlantingBranch } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Length of a straight branch, metres. */
export function branchLength(
  { start, end }: Pick<IAutoMoviePlantingBranch, "start" | "end">,
): number {
  return hypotBinary64(end.x - start.x, end.y - start.y, end.z - start.z);
}

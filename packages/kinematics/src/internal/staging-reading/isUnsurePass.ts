import type { IAutoMovieStagingAddress } from "@automovie/interface";

import type { IReadingEntry } from "./IReadingEntry";
import { isInside } from "./isInside";

/** Whether something belongs to a later pass of a cycle of which nobody knows yet how often it runs. */
export function isUnsurePass(
  cycles: readonly IReadingEntry[],
  address: IAutoMovieStagingAddress | null,
): boolean {
  return cycles.some(({ node, open, address: cycle }): boolean =>
    node.type === "cycle" && open && isInside(address, cycle) && (address!.passes[cycle.passes.length] ?? 0) > 0);
}

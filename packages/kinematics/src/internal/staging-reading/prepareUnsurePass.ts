import type { IAutoMovieStagingAddress } from "@automovie/interface";

import type { IReadingEntry } from "./IReadingEntry";
import { isInside } from "./isInside";

/** Tell whether something belongs to a later pass of a cycle of which nobody knows yet how often it runs. */
export function prepareUnsurePass(
  entries: readonly IReadingEntry[],
): (address: IAutoMovieStagingAddress | null) => boolean {
  const cycles: readonly IAutoMovieStagingAddress[] = entries.flatMap(
    ({ node, open, address }) => (node.type === "cycle" && open ? [address] : []),
  );
  return (address) => cycles.some((cycle): boolean =>
    isInside(address, cycle) && (address!.passes[cycle.passes.length] ?? 0) > 0);
}

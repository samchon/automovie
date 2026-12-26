import type { IAutoMovieMeshPhysicalSource } from "@automovie/interface";

import { searchSorted } from "../../sorted-search/searchSorted";
import type { IPhysicalSources } from "./IPhysicalSources";

/**
 * Number the points of a mesh's physical sources, through every run.
 *
 * @param sources The table, in the order in which its vertices reference it.
 */
export function preparePhysicalSources(
  sources: readonly IAutoMovieMeshPhysicalSource[],
): IPhysicalSources {
  const starts: number[] = [];
  let count: number = 0;
  for (const source of sources) {
    starts.push(count);
    count += source.count ?? 1;
  }
  // Without a run each point is an entry of its own.
  const entryOf: (reference: number) => number = count === sources.length
    ? (reference: number): number => reference
    : (reference: number): number => searchSorted(starts, reference, "right") - 1;
  return {
    count,
    at: (reference: number): IPhysicalSources.IPoint => {
      const entry: number = entryOf(reference);
      const { domain, id }: IAutoMovieMeshPhysicalSource = sources[entry]!;
      return { domain, id: id + reference - starts[entry]! };
    },
  };
}

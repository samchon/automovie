import type { IAutoMovieMeshPhysicalSource } from "@automovie/interface";

import { searchSorted } from "../../sorted-search/searchSorted";
import type { IPhysicalSources } from "./IPhysicalSources";
import { scanPhysicalSources } from "./scanPhysicalSources";

/**
 * Number the points of a mesh's physical sources, through every run.
 *
 * @param sources The table, in the order in which its vertices reference it.
 */
export function preparePhysicalSources(
  sources: readonly IAutoMovieMeshPhysicalSource[],
): IPhysicalSources {
  const starts: number[] = [];
  const count: number = scanPhysicalSources(sources, starts)!;
  // Without a run each point is an entry of its own.
  const entryOf: (reference: number) => number = count === sources.length
    ? (reference: number): number => reference
    : (reference: number): number => searchSorted(starts, reference, "right") - 1;
  return {
    count,
    at: (reference: number): IPhysicalSources.IPoint => {
      if (!Number.isInteger(reference) || reference < 0 || reference >= count)
        throw new Error("Mesh physicalVertices needs a resident source reference.");
      const entry: number = entryOf(reference);
      const { domain, id }: IAutoMovieMeshPhysicalSource = sources[entry]!;
      return { domain, id: id + (reference - starts[entry]!) };
    },
  };
}

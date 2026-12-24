import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceJoint,
} from "@automovie/interface";

import { articulationChain } from "./articulationChain";
import { indexAffordances } from "./indexAffordances";

/**
 * The independent articulation upstream of a coordinate, or null for an
 * unknown, non-articulating or cyclic chain.
 */
export function articulationLeader(
  affordances: readonly IAutoMovieAffordance[],
  id: string,
): string | null {
  const path: IAutoMovieAffordanceJoint[] | null = articulationChain(
    indexAffordances(affordances),
    id,
  );
  return path === null ? null : path[path.length - 1]!.id;
}

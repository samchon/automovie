import type {
  IAutoMovieDependencyError,
  IAutoMovieResult,
} from "@automovie/interface";

import { createBinaryMinHeap } from "../priority-queue/createBinaryMinHeap";
import type { IBinaryMinHeap } from "../priority-queue/IBinaryMinHeap";
import { dependencyCycleErrors } from "./dependencyCycleErrors";

/**
 * Rank ready slots by declaration order using Kahn's topological sort.
 *
 * Count repeated prerequisites on both sides. Each edge releases once and
 * each slot enters the heap once. The walk costs O(E + V log V).
 *
 * @see https://doi.org/10.1145/368996.369025
 */
export function orderDependencySlots(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
): IAutoMovieResult<Uint32Array, IAutoMovieDependencyError, null> {
  const ready: IBinaryMinHeap<number> = createBinaryMinHeap(
    (a: number, b: number): boolean => a < b,
  );
  const remaining: Uint32Array = new Uint32Array(inputs.length);
  for (let i: number = 0; i < inputs.length; ++i) {
    remaining[i] = inputs[i]!.length;
    if (remaining[i] === 0) ready.push(i);
  }
  const rank: Uint32Array = new Uint32Array(inputs.length);
  let emitted: number = 0;
  while (ready.size() !== 0) {
    const slot: number = ready.pop();
    rank[slot] = emitted++;
    for (const consumer of consumers[slot]!)
      if (--remaining[consumer]! === 0) ready.push(consumer);
  }
  if (emitted !== inputs.length)
    return {
      success: false,
      value: null,
      errors: dependencyCycleErrors(inputs, consumers),
    };
  return { success: true, value: rank };
}

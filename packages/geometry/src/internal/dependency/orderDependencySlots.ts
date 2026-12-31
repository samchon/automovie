import type {
  IAutoMovieDependencyError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBinaryMinHeap } from "../priority-queue/IBinaryMinHeap";
import { createBinaryMinHeap } from "../priority-queue/createBinaryMinHeap";
import { dependencyCycleErrors } from "./dependencyCycleErrors";

/**
 * Rank ready slots by declaration or release order using Kahn's topological sort.
 *
 * Count repeated prerequisites on both sides. Each edge releases once and
 * each slot enters the queue once. FIFO costs O(E + V), a heap O(E + V log V).
 *
 * @see https://doi.org/10.1145/368996.369025
 */
export function orderDependencySlots(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
  priority: "declaration" | "fifo",
): IAutoMovieResult<Uint32Array, IAutoMovieDependencyError, null> {
  const ready: IBinaryMinHeap<number> | number[] = priority === "declaration"
    ? createBinaryMinHeap((a: number, b: number): boolean => a < b)
    : [];
  // Once the last prerequisite has released a slot, no later edge can
  // decrement its count. Reuse that cell for its final rank on emission.
  const counts: Uint32Array = new Uint32Array(inputs.length);
  for (let i: number = 0; i < inputs.length; ++i) {
    counts[i] = inputs[i]!.length;
    if (counts[i] === 0) ready.push(i);
  }
  let emitted: number = 0;
  while (Array.isArray(ready) ? emitted < ready.length : ready.size() !== 0) {
    const slot: number = Array.isArray(ready) ? ready[emitted]! : ready.pop();
    counts[slot] = emitted++;
    for (const consumer of consumers[slot]!)
      if ((--counts[consumer]!) === 0) ready.push(consumer);
  }
  if (emitted !== inputs.length)
    return {
      success: false,
      value: null,
      errors: dependencyCycleErrors(inputs, consumers),
    };
  return { success: true, value: counts };
}

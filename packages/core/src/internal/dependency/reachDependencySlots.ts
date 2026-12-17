import type {
  IAutoMovieDependencyError,
  IAutoMovieResult,
} from "@automovie/interface";

import { dependencyReferenceError } from "./dependencyReferenceError";
import { visitDependencyEntries } from "./visitDependencyEntries";

/**
 * Follow only reached edges and return the selected subsequence of the plan.
 *
 * Without explicit ranks every prerequisite has a lower ordinal. An initial
 * interval of roots or a final interval of changes is then already closed.
 * For any other order only the entire interval has this guarantee.
 */
export function reachDependencySlots(
  slots: readonly number[],
  field: "roots" | "changed",
  edges: readonly (readonly number[])[],
  rank: Uint32Array | undefined,
  reverse?: () => readonly (readonly number[])[],
): IAutoMovieResult<readonly number[], IAutoMovieDependencyError, null> {
  const count: number = edges.length;
  const length: number = slots.length;
  const offset: number = field === "roots" ? 0 : count - length;
  let reached: Set<number> | undefined =
    length <= count && (rank === undefined || length === count)
      ? undefined
      : new Set();
  const errors: IAutoMovieDependencyError[] = [];
  visitDependencyEntries(
    slots,
    (slot: number, i: number): void => {
      if (!Number.isInteger(slot) || slot < 0 || slot >= count) {
        errors.push(dependencyReferenceError(`$input.${field}[${i}]`, slot, count));
        return;
      }
      if (errors.length !== 0) return;
      if (reached === undefined) {
        if (slot === offset + i) return;
        // Reconstruct the verified prefix without rereading the caller.
        reached = new Set();
        for (let j: number = 0; j < i; ++j) reached.add(offset + j);
      }
      reached.add(slot);
    },
    (first: number, last: number): void => {
      errors.push(dependencyReferenceError(
        `$input.${field}[${first}]`, undefined, count, undefined,
        last === first ? undefined : `$input.${field}[${last}]`,
      ));
    },
    length,
  );
  if (errors.length !== 0) return { success: false, value: null, errors };
  if (length === 0) return { success: true, value: [] };
  if (reached === undefined) return interval(offset, length);
  if (reached.size === count) return interval(0, count);
  const neighbors: readonly (readonly number[])[] = reverse === undefined
    ? edges
    : reverse();
  for (const slot of reached) {
    for (const next of neighbors[slot]!) {
      reached.add(next);
      if (reached.size === count) return interval(0, count);
    }
  }
  const value: number[] = [...reached];
  value.sort(
    rank === undefined
      ? (a: number, b: number): number => a - b
      : (a: number, b: number): number => rank[a]! - rank[b]!,
  );
  return { success: true, value };

  /** Publish a detached interval. Explicit ranks apply only to a full plan. */
  function interval(
    first: number,
    size: number,
  ): IAutoMovieResult<readonly number[], IAutoMovieDependencyError, null> {
    const result: number[] = new Array<number>(size);
    if (rank === undefined)
      for (let i: number = 0; i < size; ++i) result[i] = first + i;
    else for (let i: number = 0; i < size; ++i) result[rank[i]!] = i;
    return { success: true, value: result };
  }
}

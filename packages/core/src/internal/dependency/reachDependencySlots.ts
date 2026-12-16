import type {
  IAutoMovieDependencyError,
  IAutoMovieResult,
} from "@automovie/interface";

import { dependencyReferenceError } from "./dependencyReferenceError";
import { visitDependencyEntries } from "./visitDependencyEntries";

/**
 * Follow only reached edges and return the selected subsequence of the plan.
 *
 * Set iteration visits newly added slots in the same walk. Each request owns
 * its visited set, so nested reads cannot disturb each other.
 */
export function reachDependencySlots(
  slots: readonly number[],
  field: "roots" | "changed",
  edges: readonly (readonly number[])[],
  rank: Uint32Array | undefined,
  reverse?: () => readonly (readonly number[])[],
): IAutoMovieResult<readonly number[], IAutoMovieDependencyError, null> {
  const reached: Set<number> = new Set();
  const errors: IAutoMovieDependencyError[] = [];
  visitDependencyEntries(
    slots,
    (slot: number, i: number): void => {
      if (!Number.isInteger(slot) || slot < 0 || slot >= edges.length)
        errors.push(dependencyReferenceError(`$input.${field}[${i}]`, slot, edges.length));
      else reached.add(slot);
    },
    (first: number, last: number): void => {
      errors.push(dependencyReferenceError(
        `$input.${field}[${first}]`, undefined, edges.length, undefined,
        last === first ? undefined : `$input.${field}[${last}]`,
      ));
    },
  );
  if (errors.length !== 0) return { success: false, value: null, errors };
  if (reached.size === 0) return { success: true, value: [] };
  // A complete construction already demands every output. Invert the ranks
  // once without revisiting any edges or sorting the requested slots.
  if (reached.size === edges.length) {
    const value: number[] = new Array<number>(edges.length);
    for (let i: number = 0; i < edges.length; ++i)
      value[rank === undefined ? i : rank[i]!] = i;
    return { success: true, value };
  }
  const neighbors: readonly (readonly number[])[] = reverse === undefined ? edges : reverse();
  for (const slot of reached)
    for (const next of neighbors[slot]!) reached.add(next);
  const value: number[] = [...reached];
  value.sort(rank === undefined
    ? (a: number, b: number): number => a - b
    : (a: number, b: number): number => rank[a]! - rank[b]!);
  return { success: true, value };
}

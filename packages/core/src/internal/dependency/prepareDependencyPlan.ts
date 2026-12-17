import type {
  IAutoMovieDependencyError,
  IAutoMovieDependencyPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { dependencyCycleErrors } from "./dependencyCycleErrors";
import { dependencyReferenceError } from "./dependencyReferenceError";
import { orderDependencySlots } from "./orderDependencySlots";
import { reachDependencySlots } from "./reachDependencySlots";
import { visitDependencyEntries } from "./visitDependencyEntries";

/**
 * Snapshot each prerequisite once. Build the reverse index on first use.
 *
 * With declaration priority and only backward references, the least
 * remaining ordinal is always ready. FIFO can still put another slot first.
 */
export function prepareDependencyPlan(
  prerequisites: readonly (readonly number[])[],
  priority: "declaration" | "fifo",
): IAutoMovieResult<IAutoMovieDependencyPlan, IAutoMovieDependencyError, null> {
  const count: number = prerequisites.length;
  const inputs: number[][] = [];
  let consumers: number[][] | undefined;
  const errors: IAutoMovieDependencyError[] = [];
  let ordered: boolean = true;
  visitDependencyEntries(
    prerequisites,
    (row: readonly number[], i: number): void => {
      const owned: number[] = [];
      inputs[i] = owned;
      visitDependencyEntries(
        row,
        (slot: number, j: number): void => {
          if (!Number.isInteger(slot) || slot < 0 || slot >= count) {
            errors.push(
              dependencyReferenceError(
                `$input.prerequisites[${i}][${j}]`,
                slot,
                count,
                i,
              ),
            );
            return;
          }
          owned[j] = slot;
          if (slot >= i) ordered = false;
        },
        (first: number, last: number): void => {
          errors.push(
            dependencyReferenceError(
              `$input.prerequisites[${i}][${first}]`,
              undefined,
              count,
              i,
              last === first ? undefined : `$input.prerequisites[${i}][${last}]`,
            ),
          );
        },
      );
    },
    (first: number, last: number): void => {
      errors.push(
        dependencyReferenceError(
          `$input.prerequisites[${first}]`,
          undefined,
          count,
          first,
          last === first ? undefined : `$input.prerequisites[${last}]`,
        ),
      );
    },
    count,
  );
  if (errors.length !== 0)
    return {
      success: false,
      value: null,
      errors: ordered ? errors : errors.concat(dependencyCycleErrors(inputs, reverseSparse())),
    };
  let rank: Uint32Array | undefined;
  if (!ordered || priority === "fifo") {
    const order: ReturnType<typeof orderDependencySlots> = orderDependencySlots(
      inputs,
      reverse(),
      priority,
    );
    if (!order.success) return order;
    rank = order.value;
  }
  return {
    success: true,
    value: {
      select: (
        roots: readonly number[],
      ): ReturnType<typeof reachDependencySlots> =>
        reachDependencySlots(roots, "roots", inputs, rank),
      affected: (
        changed: readonly number[],
      ): ReturnType<typeof reachDependencySlots> =>
        reachDependencySlots(changed, "changed", inputs, rank, reverse),
    },
  };

  function reverse(): readonly (readonly number[])[] {
    if (consumers !== undefined) return consumers;
    consumers = inputs.map((): number[] => []);
    for (let i: number = 0; i < inputs.length; ++i)
      for (const slot of inputs[i]!) consumers[slot]!.push(i);
    return consumers;
  }

  // Malformed declarations can have very large runs of missing rows or
  // operands. Only visit admitted edges while isolating independent cycles.
  function reverseSparse(): number[][] {
    const sparse: number[][] = [];
    for (const index of Object.keys(inputs)) {
      const row: readonly number[] = inputs[Number(index)]!;
      for (const key of Object.keys(row))
        (sparse[row[Number(key)]!] ??= []).push(Number(index));
    }
    return sparse;
  }
}

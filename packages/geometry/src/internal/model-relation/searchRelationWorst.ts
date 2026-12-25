import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IRelationKinematics } from "./IRelationKinematics";
import type { IRelationMiss } from "./IRelationMiss";

/**
 * Search the exact pose domain of `relationStates` lazily in depth-first
 * lexicographic order (Cartesian end combinations followed by single-axis
 * interior samples), without materializing the Cartesian product in memory.
 *
 * When `upperBound` is supplied (and certified sound), any subtree whose
 * maximum possible `missing` cannot exceed `Math.max(near, worst.miss.missing)`
 * is pruned intact, preserving exact findings and first-worst tie order.
 */
export function searchRelationWorst(
  drivers: readonly IRelationKinematics.IDriver[],
  near: number,
  evaluate: (at: IAutoMovieModelReader.IState) => IRelationMiss,
  upperBound:
    | ((
        assigned: ReadonlyMap<string, readonly number[]>,
        includeInner: boolean,
      ) => number)
    | null,
): { readonly miss: IRelationMiss; readonly at: IAutoMovieModelReader.IState } | undefined {
  let worst:
    | { readonly miss: IRelationMiss; readonly at: IAutoMovieModelReader.IState }
    | undefined;

  const threshold = (): number =>
    worst ? Math.max(near, worst.miss.missing) : near;

  const assigned: Map<string, readonly number[]> = new Map();

  // Root check over the entire domain (both Cartesian ends and interior samples).
  if (upperBound && upperBound(assigned, true) <= near) return undefined;

  // 1. Lazy depth-first traversal of Cartesian end combinations in exact `relationStates` order.
  const visitCartesian = (depth: number): void => {
    if (upperBound && depth < drivers.length) {
      if (upperBound(assigned, false) <= threshold()) return;
    }
    if (depth === drivers.length) {
      const at: IAutoMovieModelReader.IState = Object.fromEntries(assigned);
      const miss: IRelationMiss = evaluate(at);
      if (!worst || miss.missing > worst.miss.missing) worst = { miss, at };
      return;
    }
    const driver: IRelationKinematics.IDriver = drivers[depth]!;
    for (const row of driver.rows) {
      assigned.set(driver.id, row);
      visitCartesian(depth + 1);
    }
    assigned.delete(driver.id);
  };

  visitCartesian(0);

  // 2. Single-axis interior samples (all other drivers at zero) in exact `relationStates` order.
  if (drivers.length > 0) {
    // Pre-populate zeros for all other drivers when bounding an inner point.
    const zeroAssigned: Map<string, readonly number[]> = new Map();
    for (const driver of drivers) zeroAssigned.set(driver.id, driver.rows[0]!);

    for (const driver of drivers) {
      if (!driver.innerRows.length) continue;
      for (const row of driver.innerRows) {
        if (upperBound) {
          zeroAssigned.set(driver.id, row);
          const bound: number = upperBound(zeroAssigned, false);
          zeroAssigned.set(driver.id, driver.rows[0]!);
          if (bound <= threshold()) continue;
        }
        const at: IAutoMovieModelReader.IState = { [driver.id]: row };
        const miss: IRelationMiss = evaluate(at);
        if (!worst || miss.missing > worst.miss.missing) worst = { miss, at };
      }
    }
  }

  return worst;
}

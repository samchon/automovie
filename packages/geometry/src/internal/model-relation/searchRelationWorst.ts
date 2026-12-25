import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IRelationKinematics } from "./IRelationKinematics";
import type { IRelationMiss } from "./IRelationMiss";

/**
 * Search the exact pose domain of `relationStates` lazily in depth-first
 * lexicographic order (Cartesian end combinations across drivers and axes,
 * followed by single-axis interior samples), without materializing either
 * cross-driver or per-driver `3^axes` Cartesian arrays in memory.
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

  // 1. Lazy depth-first traversal of Cartesian end combinations in exact `relationStates` order
  //    (outer = driver index, inner = axis index within that driver).
  const visitAxis = (
    driverIndex: number,
    axisIndex: number,
    partialRow: number[],
  ): void => {
    if (driverIndex === drivers.length) {
      const at: IAutoMovieModelReader.IState = Object.fromEntries(
        Array.from(assigned.entries(), ([id, row]) => [id, [...row]]),
      );
      const miss: IRelationMiss = evaluate(at);
      if (!worst || miss.missing > worst.miss.missing) worst = { miss, at };
      return;
    }
    const driver: IRelationKinematics.IDriver = drivers[driverIndex]!;
    if (axisIndex === 0) {
      if (upperBound && upperBound(assigned, false) <= threshold()) return;
      if (driver.axisEnds.length === 0) {
        assigned.set(driver.id, []);
        visitAxis(driverIndex + 1, 0, []);
        assigned.delete(driver.id);
        return;
      }
    }
    const ends: readonly number[] = driver.axisEnds[axisIndex]!;
    const isLastAxis: boolean = axisIndex + 1 === driver.axisEnds.length;
    for (const end of ends) {
      partialRow.push(end);
      assigned.set(driver.id, partialRow);
      if (isLastAxis) {
        visitAxis(driverIndex + 1, 0, []);
      } else {
        if (!upperBound || upperBound(assigned, false) > threshold())
          visitAxis(driverIndex, axisIndex + 1, partialRow);
      }
      partialRow.pop();
    }
    if (axisIndex === 0) assigned.delete(driver.id);
    else assigned.set(driver.id, partialRow);
  };

  visitAxis(0, 0, []);

  // 2. Single-axis interior samples (all other drivers at zero) in exact `relationStates` order.
  if (drivers.length > 0) {
    const zeroAssigned: Map<string, readonly number[]> = new Map();
    for (const driver of drivers) zeroAssigned.set(driver.id, driver.zeroRow);

    for (const driver of drivers) {
      if (!driver.innerRows.length) continue;
      for (const row of driver.innerRows) {
        if (upperBound) {
          zeroAssigned.set(driver.id, row);
          const bound: number = upperBound(zeroAssigned, false);
          zeroAssigned.set(driver.id, driver.zeroRow);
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

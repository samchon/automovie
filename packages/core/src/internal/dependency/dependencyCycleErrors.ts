import type { IAutoMovieDependencyError } from "@automovie/interface";

import { dependencyCycleError } from "./dependencyCycleError";

/**
 * Report one witness per cyclic strongly connected component.
 *
 * Kosaraju's two depth-first passes use explicit stacks. The first finishes
 * prerequisites before consumers except at back edges. In reverse finish
 * order, walking the transpose stays in one as-yet-unassigned component.
 * Index only valid declarations, retaining original sparse input ordinals.
 *
 * @see https://doi.org/10.1016/0898-1221(81)90008-0
 */
export function dependencyCycleErrors(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
): IAutoMovieDependencyError[] {
  const slots: number[] = Object.keys(inputs).map(Number);
  const visited: Set<number> = new Set();
  const finished: number[] = [];
  for (const start of slots) {
    if (visited.has(start)) continue;
    const stack: number[] = [start];
    while (stack.length !== 0) {
      const current: number = stack.pop()!;
      if (current < 0) {
        finished.push(-current - 1);
        continue;
      }
      if (visited.has(current)) continue;
      visited.add(current);
      // Encode the return from this vertex separately from every slot.
      stack.push(-current - 1);
      const row: readonly number[] = inputs[current]!;
      for (const key of Object.keys(row)) {
        const next: number = row[Number(key)]!;
        if (Object.hasOwn(inputs, next) && !visited.has(next)) stack.push(next);
      }
    }
  }
  const labels: Map<number, number> = new Map();
  while (finished.length !== 0) {
    const start: number = finished.pop()!;
    if (labels.has(start)) continue;
    const members: Set<number> = new Set([start]);
    let minimum: number = start;
    for (const slot of members) {
      minimum = Math.min(minimum, slot);
      for (const next of consumers[slot] ?? [])
        if (!labels.has(next)) members.add(next);
    }
    for (const slot of members) labels.set(slot, minimum);
  }
  const errors: IAutoMovieDependencyError[] = [];
  for (const start of slots)
    if (labels.get(start) === start) {
      const failure: IAutoMovieDependencyError | undefined =
        dependencyCycleError(inputs, labels, start);
      if (failure !== undefined) errors.push(failure);
    }
  return errors;
}

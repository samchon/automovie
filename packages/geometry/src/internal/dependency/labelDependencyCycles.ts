import { labelDenseDependencyCycles } from "./labelDenseDependencyCycles";

/**
 * The least slot of each slot's strongly connected component.
 *
 * Kosaraju's two depth-first passes use explicit stacks. The first finishes
 * prerequisites before consumers except at back edges. In reverse finish
 * order, walking the transpose stays in one as-yet-unassigned component.
 * Index only valid declarations, retaining original sparse input ordinals.
 *
 * Dense graphs run directly over integer indices with typed visited flags and
 * reused stacks (zero `Object.keys` / `Set` allocations); any hole switches
 * seamlessly to sparse key enumeration so malformed sparse gaps stay O(active).
 *
 * @see https://doi.org/10.1016/0898-1221(81)90008-0
 */
export function labelDependencyCycles(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
): ReadonlyMap<number, number> {
  const count: number = inputs.length;
  // Probe prefix for sparseness: dense arrays pass without calling Object.keys.
  let dense: boolean = true;
  for (let i: number = 0; i < count; ++i) {
    if (!(i in inputs)) {
      dense = false;
      break;
    }
  }
  if (dense) {
    const denseLabels: readonly number[] = labelDenseDependencyCycles(inputs, consumers);
    const map: Map<number, number> = new Map();
    for (let i: number = 0; i < count; ++i) map.set(i, denseLabels[i]!);
    return map;
  }
  return labelSparseCycles(inputs, consumers);
}

function labelSparseCycles(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
): ReadonlyMap<number, number> {
  const visited: Set<number> = new Set();
  const finished: number[] = [];
  const stack: number[] = [];
  for (const key of Object.keys(inputs)) {
    const start: number = Number(key);
    if (visited.has(start)) continue;
    stack.push(start);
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
      for (const rowKey of Object.keys(row)) {
        const next: number = row[Number(rowKey)]!;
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
      if (slot < minimum) minimum = slot;
      const rev: readonly number[] | undefined = consumers[slot];
      if (rev === undefined) continue;
      for (let j: number = 0; j < rev.length; ++j) {
        const next: number = rev[j]!;
        if (!labels.has(next)) members.add(next);
      }
    }
    for (const slot of members) labels.set(slot, minimum);
  }
  return labels;
}

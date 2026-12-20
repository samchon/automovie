/**
 * The least slot of each slot's strongly connected component.
 *
 * Kosaraju's two depth-first passes use explicit stacks. The first finishes
 * prerequisites before consumers except at back edges. In reverse finish
 * order, walking the transpose stays in one as-yet-unassigned component.
 * Index only valid declarations, retaining original sparse input ordinals.
 *
 * @see https://doi.org/10.1016/0898-1221(81)90008-0
 */
export function labelDependencyCycles(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
): ReadonlyMap<number, number> {
  const visited: Set<number> = new Set();
  const finished: number[] = [];
  for (const start of Object.keys(inputs).map(Number)) {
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
  return labels;
}

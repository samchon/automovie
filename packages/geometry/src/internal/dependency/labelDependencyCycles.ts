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
  if (dense) return labelDenseCycles(inputs, consumers, count);
  return labelSparseCycles(inputs, consumers);
}

function labelDenseCycles(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
  count: number,
): ReadonlyMap<number, number> {
  const visited: Uint8Array = new Uint8Array(count);
  const finished: number[] = [];
  const stack: number[] = [];
  for (let start: number = 0; start < count; ++start) {
    if (visited[start] !== 0) continue;
    stack.push(start);
    while (stack.length !== 0) {
      const current: number = stack.pop()!;
      if (current < 0) {
        finished.push(-current - 1);
        continue;
      }
      if (visited[current] !== 0) continue;
      visited[current] = 1;
      // Encode the return from this vertex separately from every slot.
      stack.push(-current - 1);
      const row: readonly number[] = inputs[current]!;
      const rowLen: number = row.length;
      for (let j: number = 0; j < rowLen; ++j) {
        if (!(j in row)) continue;
        const next: number = row[j]!;
        if (next >= 0 && next < count && visited[next] === 0) stack.push(next);
      }
    }
  }
  const labels: Map<number, number> = new Map();
  const assigned: Uint8Array = new Uint8Array(count);
  const members: number[] = [];
  while (finished.length !== 0) {
    const start: number = finished.pop()!;
    if (assigned[start] !== 0) continue;
    assigned[start] = 1;
    members.length = 0;
    members.push(start);
    let minimum: number = start;
    for (let head: number = 0; head < members.length; ++head) {
      const slot: number = members[head]!;
      if (slot < minimum) minimum = slot;
      const rev: readonly number[] | undefined = consumers[slot];
      if (rev === undefined) continue;
      for (let j: number = 0; j < rev.length; ++j) {
        const next: number = rev[j]!;
        if (next >= 0 && next < count) {
          if (assigned[next] === 0) {
            assigned[next] = 1;
            members.push(next);
          }
        } else if (!labels.has(next)) {
          labels.set(next, -1);
          members.push(next);
        }
      }
    }
    for (let j: number = 0; j < members.length; ++j)
      labels.set(members[j]!, minimum);
  }
  return labels;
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

import { labelDependencyCycles } from "./labelDependencyCycles";

/**
 * Dense strongly connected component labeling returning a direct slot-indexed
 * array with zero `Map` allocation on dense graphs.
 *
 * @see https://doi.org/10.1016/0898-1221(81)90008-0
 */
export function labelDenseDependencyCycles(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
): readonly number[] {
  const count: number = inputs.length;
  for (let i: number = 0; i < count; ++i) {
    if (!(i in inputs)) {
      const sparse: ReadonlyMap<number, number> = labelDependencyCycles(
        inputs,
        consumers,
      );
      return inputs.map((_: readonly number[], slot: number): number =>
        sparse.get(slot)!,
      );
    }
  }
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
  const labels: number[] = new Array<number>(count).fill(-1);
  const assigned: Uint8Array = new Uint8Array(count);
  const members: number[] = [];
  let extra: Map<number, number> | undefined;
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
        } else {
          if (extra === undefined) extra = new Map();
          if (!extra.has(next)) {
            extra.set(next, -1);
            members.push(next);
          }
        }
      }
    }
    for (let j: number = 0; j < members.length; ++j) {
      const member: number = members[j]!;
      if (member >= 0 && member < count) labels[member] = minimum;
    }
  }
  return labels;
}

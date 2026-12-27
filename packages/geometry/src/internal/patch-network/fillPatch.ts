import { patchPattern } from "./patchPattern";

/**
 * Remove as many complete strips along each side as its two neighbours
 * allow, leaving at least one edge on each. Reducing a count cannot make
 * a previous trim possible again. Emit the strips in boundary order.
 */
export function fillPatch(
  boundary: readonly (readonly number[])[],
  vertex: () => number,
  emit: (face: number[]) => void,
): void {
  const sides = boundary.map((side) => [...side]);
  for (let i = 0; i < sides.length; ++i) {
    const left = sides[(i + sides.length - 1) % sides.length]!;
    const right = sides[(i + 1) % sides.length]!;
    const depth = Math.min(left.length, right.length) - 2;
    for (let j = 1; j <= depth; ++j) {
      const row = sides[i]!;
      const next = [left[left.length - j - 1]!];
      for (let k = 1; k + 1 < row.length; ++k) next.push(vertex());
      next.push(right[j]!);
      for (let k = 1; k < row.length; ++k)
        emit([row[k - 1]!, row[k]!, next[k]!, next[k - 1]!]);
      sides[i] = next;
    }
    left.length -= depth;
    if (depth) right.splice(0, depth);
  }
  patchPattern(sides, vertex, emit);
}

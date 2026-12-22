/**
 * Seven numbers per hierarchy node: the area vector of its triangles, their
 * centre of area and the radius that encloses them.
 *
 * Barill, Dickson, Schmidt, Levin and Jacobson 2018, "Fast Winding Numbers for
 * Soups and Clouds", first-order expansion.
 */
export function sumTriangleDipoles(
  positions: Float64Array, triangles: Int32Array, nodes: Int32Array,
): Float64Array {
  const count: number = nodes.length / 2;
  const out: Float64Array = new Float64Array(7 * count);
  const areas: Float64Array = new Float64Array(count);
  // Children follow their parent, so the reverse order meets them first.
  for (let node = count - 1; node >= 0; --node) {
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    const o: number = 7 * node;
    const add = (area: number, vector: readonly number[], centre: readonly number[]): void => {
      areas[node]! += area;
      for (let a = 0; a < 3; ++a) {
        out[o + a]! += vector[a]!;
        out[o + 3 + a]! += area * centre[a]!;
      }
    };
    if (second > 0)
      for (const child of [first, second])
        add(areas[child]!, [...out.subarray(7 * child, 7 * child + 3)], [...out.subarray(7 * child + 3, 7 * child + 6)]);
    else
      for (let k = first; k < first - second; ++k) {
        const [a, b, c] = [3 * triangles[3 * k]!, 3 * triangles[3 * k + 1]!, 3 * triangles[3 * k + 2]!];
        const [ux, uy, uz] = [0, 1, 2].map((i) => positions[b + i]! - positions[a + i]!) as [number, number, number];
        const [vx, vy, vz] = [0, 1, 2].map((i) => positions[c + i]! - positions[a + i]!) as [number, number, number];
        const vector: number[] = [(uy * vz - uz * vy) / 2, (uz * vx - ux * vz) / 2, (ux * vy - uy * vx) / 2];
        add(Math.hypot(...vector), vector, [0, 1, 2].map((i) => (positions[a + i]! + positions[b + i]! + positions[c + i]!) / 3));
      }
    for (let a = 0; a < 3; ++a) out[o + 3 + a]! /= areas[node]! || 1;
    if (second > 0)
      for (const child of [first, second]) {
        const apart: number = Math.hypot(...[3, 4, 5].map((i) => out[7 * child + i]! - out[o + i]!));
        out[o + 6] = Math.max(out[o + 6]!, apart + out[7 * child + 6]!);
      }
    else
      for (let k = 3 * first; k < 3 * (first - second); ++k)
        out[o + 6] = Math.max(out[o + 6]!, Math.hypot(...[0, 1, 2].map((i) => positions[3 * triangles[k]! + i]! - out[o + 3 + i]!)));
  }
  return out;
}

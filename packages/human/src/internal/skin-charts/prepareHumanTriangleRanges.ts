/**
 * Bound consecutive skin triangles once and return the index intervals of
 * blocks meeting a query, in mesh order. A block may contain other triangles.
 *
 * @param positions Rest vertices as xyz triples.
 * @param indices Vertex triples in drawing order.
 * @returns A reader whose predicate sees each box's low xyz and high xyz
 *   starting at the supplied offset. Intervals exclude their upper end.
 */
export function prepareHumanTriangleRanges(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): (
  meets: (bounds: Float64Array, base: number) => boolean,
) => (readonly [start: number, stop: number])[] {
  // Each leaf groups 32 consecutive triangles, preserving the original cut order.
  const size: number = 3 * 32;
  let leaves: number = 1;
  while (leaves * size < indices.length) leaves *= 2;
  const bounds = new Float64Array(12 * leaves);
  for (let node = leaves; node < 2 * leaves; ++node) {
    const start: number = (node - leaves) * size;
    const stop: number = Math.min(start + size, indices.length);
    const base: number = 6 * node;
    bounds.fill(Infinity, base, base + 3);
    bounds.fill(-Infinity, base + 3, base + 6);
    for (let at = start; at < stop; ++at) {
      const vertex: number = 3 * indices[at]!;
      for (let k = 0; k < 3; ++k) {
        const value: number = positions[vertex + k]!;
        bounds[base + k] = Math.min(bounds[base + k]!, value);
        bounds[base + k + 3] = Math.max(bounds[base + k + 3]!, value);
      }
    }
  }
  for (let node = leaves - 1; node > 0; --node)
    for (let k = 0; k < 3; ++k) {
      const a: number = 12 * node + k;
      bounds[6 * node + k] = Math.min(bounds[a]!, bounds[a + 6]!);
      bounds[6 * node + k + 3] = Math.max(bounds[a + 3]!, bounds[a + 9]!);
    }
  return (meets) => {
    const spans: (readonly [number, number])[] = [];
    function visit(node: number): void {
      const base: number = 6 * node;
      if (bounds[base] === Infinity || !meets(bounds, base)) return;
      if (node >= leaves) {
        const start: number = (node - leaves) * size;
        spans.push([start, Math.min(start + size, indices.length)]);
      } else {
        visit(2 * node);
        visit(2 * node + 1);
      }
    }
    visit(1);
    return spans;
  };
}

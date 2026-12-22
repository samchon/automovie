/** Sort triangles into a hierarchy of boxes, split at the median. */
export function buildTriangleHierarchy(
  positions: Float64Array,
  source: readonly number[],
): { triangles: Int32Array; bounds: Float64Array; nodes: Int32Array } {
  const count: number = source.length / 3;
  const centres: Float64Array = new Float64Array(3 * count);
  for (let k = 0; k < count; ++k)
    for (let a = 0; a < 3; ++a)
      centres[3 * k + a] = positions[3 * source[3 * k]! + a]!
        + positions[3 * source[3 * k + 1]! + a]! + positions[3 * source[3 * k + 2]! + a]!;
  const order: number[] = Array.from({ length: count }, (_, k) => k);
  const bounds: number[] = [];
  const nodes: number[] = [];
  function split(from: number, to: number): number {
    const node: number = nodes.length / 2;
    nodes.push(0, 0);
    const box: number[] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const middle: number[] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; ++i)
      for (let a = 0; a < 3; ++a) {
        const c: number = centres[3 * order[i]! + a]!;
        middle[a] = Math.min(middle[a]!, c);
        middle[a + 3] = Math.max(middle[a + 3]!, c);
        for (let k = 0; k < 3; ++k) {
          const x: number = positions[3 * source[3 * order[i]! + k]! + a]!;
          box[a] = Math.min(box[a]!, x);
          box[a + 3] = Math.max(box[a + 3]!, x);
        }
      }
    bounds.push(...box);
    if (to - from <= 4) {
      nodes[2 * node] = from;
      nodes[2 * node + 1] = from - to;
      return node;
    }
    const spans: number[] = [0, 1, 2].map((a) => middle[a + 3]! - middle[a]!);
    const axis: number = spans.indexOf(Math.max(...spans));
    const part: number[] = order.slice(from, to)
      .sort((p, q) => centres[3 * p + axis]! - centres[3 * q + axis]! || p - q);
    for (let i = from; i < to; ++i) order[i] = part[i - from]!;
    const half: number = (from + to) >> 1;
    nodes[2 * node] = split(from, half);
    nodes[2 * node + 1] = split(half, to);
    return node;
  }
  split(0, count);
  return {
    triangles: Int32Array.from(order.flatMap((k) => [source[3 * k]!, source[3 * k + 1]!, source[3 * k + 2]!])),
    bounds: Float64Array.from(bounds),
    nodes: Int32Array.from(nodes),
  };
}

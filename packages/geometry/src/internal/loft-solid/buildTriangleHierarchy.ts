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
        + positions[3 * source[3 * k +
          1]! +
          a]! + positions[3 * source[3 * k +
          2]! +
          a]!;
  const order: Int32Array = Int32Array.from({ length: count }, (_, k) => k);
  // Every node but a leaf has two children, and a leaf keeps two triangles or
  // more unless it is the only one.
  const bounds: Float64Array = new Float64Array(6 * Math.max(1, count));
  const nodes: Int32Array = new Int32Array(2 * Math.max(1, count));
  let made: number = 0;
  function split(from: number, to: number): number {
    const node: number = made++;
    const box: number = 6 * node;
    if (to - from <= 4) {
      nodes[2 * node] = from;
      nodes[2 * node + 1] = from - to;
      for (let a = 0; a < 3; ++a) {
        let low: number = Infinity;
        let high: number = -Infinity;
        for (let i = from; i < to; ++i)
          for (let k = 0; k < 3; ++k) {
            const x: number = positions[3 * source[3 * order[i]! + k]! + a]!;
            low = Math.min(low, x);
            high = Math.max(high, x);
          }
        bounds[box + a] = low;
        bounds[box + a + 3] = high;
      }
      return node;
    }
    let axis: number = 0;
    let widest: number = -1;
    for (let a = 0; a < 3; ++a) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let i = from; i < to; ++i) {
        const c: number = centres[3 * order[i]! + a]!;
        if (c < low) low = c;
        if (c > high) high = c;
      }
      if (high - low > widest) {
        axis = a;
        widest = high - low;
      }
    }
    const half: number = (from + to) >> 1;
    part(order, centres, axis, from, to - 1, half);
    const first: number = split(from, half);
    const second: number = split(half, to);
    nodes[2 * node] = first;
    nodes[2 * node + 1] = second;
    for (let a = 0; a < 3; ++a) {
      bounds[box +
        a] =
        Math.min(bounds[6 * first + a]!, bounds[6 * second + a]!);
      bounds[box +
        a +
        3] =
        Math.max(bounds[6 * first + a + 3]!, bounds[6 * second + a + 3]!);
    }
    return node;
  }
  split(0, count);
  const triangles: Int32Array = new Int32Array(3 * count);
  for (let i = 0; i < count; ++i)
    for (let k = 0; k < 3; ++k)
      triangles[3 * i +
      k] = source[3 * order[i]! +
      k]!;
  return {
    triangles,
    bounds: bounds.slice(0, 6 * made),
    nodes: nodes.slice(0, 2 * made),
  };
}

/**
 * Move the triangles with the smaller centres before one place and the others
 * behind it (Hoare's selection). Equal centres keep the order of their numbers.
 */
function part(
  order: Int32Array, centres: Float64Array, axis: number, from: number, to: number, place: number,
): void {
  let low: number = from;
  let high: number = to;
  while (low < high) {
    const pivot: number = order[(low + high) >> 1]!;
    const middle: number = centres[3 * pivot + axis]!;
    let i: number = low;
    let j: number = high;
    while (i <= j) {
      for (;;) {
        const c: number = centres[3 * order[i]! + axis]!;
        if (c > middle || c === middle && order[i]! >= pivot) break;
        ++i;
      }
      for (;;) {
        const c: number = centres[3 * order[j]! + axis]!;
        if (c < middle || c === middle && order[j]! <= pivot) break;
        --j;
      }
      if (i > j) break;
      const held: number = order[i]!;
      order[i++] = order[j]!;
      order[j--] = held;
    }
    if (place <= j) high = j;
    else if (place >= i) low = i;
    else return;
  }
}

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
      let lx: number = Infinity;
      let ly: number = Infinity;
      let lz: number = Infinity;
      let hx: number = -Infinity;
      let hy: number = -Infinity;
      let hz: number = -Infinity;
      for (let i: number = from; i < to; ++i) {
        const t3: number = 3 * order[i]!;
        for (let k: number = 0; k < 3; ++k) {
          const p3: number = 3 * source[t3 + k]!;
          const px: number = positions[p3]!;
          const py: number = positions[p3 + 1]!;
          const pz: number = positions[p3 + 2]!;
          if (px < lx) lx = px;
          if (px > hx) hx = px;
          if (py < ly) ly = py;
          if (py > hy) hy = py;
          if (pz < lz) lz = pz;
          if (pz > hz) hz = pz;
        }
      }
      bounds[box] = lx;
      bounds[box + 1] = ly;
      bounds[box + 2] = lz;
      bounds[box + 3] = hx;
      bounds[box + 4] = hy;
      bounds[box + 5] = hz;
      return node;
    }
    let lx: number = Infinity;
    let ly: number = Infinity;
    let lz: number = Infinity;
    let hx: number = -Infinity;
    let hy: number = -Infinity;
    let hz: number = -Infinity;
    for (let i: number = from; i < to; ++i) {
      const c3: number = 3 * order[i]!;
      const cx: number = centres[c3]!;
      const cy: number = centres[c3 + 1]!;
      const cz: number = centres[c3 + 2]!;
      if (cx < lx) lx = cx;
      if (cx > hx) hx = cx;
      if (cy < ly) ly = cy;
      if (cy > hy) hy = cy;
      if (cz < lz) lz = cz;
      if (cz > hz) hz = cz;
    }
    const sx: number = hx - lx;
    const sy: number = hy - ly;
    const sz: number = hz - lz;
    const axis: number = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2;
    const half: number = (from + to) >> 1;
    part(order, centres, axis, from, to - 1, half);
    const first: number = split(from, half);
    const second: number = split(half, to);
    nodes[2 * node] = first;
    nodes[2 * node + 1] = second;
    const f6: number = 6 * first;
    const s6: number = 6 * second;
    bounds[box] = bounds[f6]! < bounds[s6]! ? bounds[f6]! : bounds[s6]!;
    bounds[box + 1] = bounds[f6 + 1]! < bounds[s6 + 1]! ? bounds[f6 + 1]! : bounds[s6 + 1]!;
    bounds[box + 2] = bounds[f6 + 2]! < bounds[s6 + 2]! ? bounds[f6 + 2]! : bounds[s6 + 2]!;
    bounds[box + 3] = bounds[f6 + 3]! > bounds[s6 + 3]! ? bounds[f6 + 3]! : bounds[s6 + 3]!;
    bounds[box + 4] = bounds[f6 + 4]! > bounds[s6 + 4]! ? bounds[f6 + 4]! : bounds[s6 + 4]!;
    bounds[box + 5] = bounds[f6 + 5]! > bounds[s6 + 5]! ? bounds[f6 + 5]! : bounds[s6 + 5]!;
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

/**
 * Arrange the triangles of a grid of quads in a hierarchy of boxes.
 *
 * Quads that lie side by side in the grid lie side by side on the skin, so halving the grid
 * across its wider side halves the skin, and no triangle has to be sorted. Children follow their
 * parent. A leaf holds at most four triangles, and a node without triangles is left out.
 */
export function arrangeLoftGrid(grid: {
  readonly positions: Float64Array;
  readonly rows: number;
  readonly columns: number;
  /** Triangles of all quads, column after column. A quad has at most two. */
  readonly source: readonly number[];
  /** Number of the first triangle of each quad, and the count of all behind the last. */
  readonly starts: Int32Array;
  /** Vertex at a corner of the quads, up to and including the last line and column. */
  readonly corner: (row: number, column: number) => number;
  /** Carry the original section cell through the same hierarchy permutation. */
  readonly placeSection?: (row: number, column: number, slot: number) => void;
}): { triangles: Int32Array; bounds: Float64Array; nodes: Int32Array; loose: Int32Array } {
  const { positions, rows, columns, source, starts, corner } = grid;
  const vertexCount: number = positions.length / 3;
  const used: Uint8Array = new Uint8Array(vertexCount);
  // Triangles before each row in all columns before each column.
  const before: Int32Array = new Int32Array((rows + 1) * (columns + 1));
  for (let c: number = 0; c < columns; ++c)
    for (let r: number = 1; r <= rows; ++r) {
      const at: number = c * (rows + 1) + r;
      before[at +
        rows +
        1] =
        before[at]! + starts[c * rows +
        r]! - starts[c *
        rows]!;
    }
  const countOf = (r0: number, r1: number, c0: number, c1: number): number =>
    before[c1 * (rows + 1) + r1]! - before[c1 * (rows + 1) + r0]!
      - before[c0 * (rows + 1) + r1]! + before[c0 * (rows + 1) + r0]!;
  const apart = (one: number, other: number): number => {
    const x: number = positions[3 * one]! - positions[3 * other]!;
    const y: number = positions[3 * one + 1]! - positions[3 * other + 1]!;
    const z: number = positions[3 * one + 2]! - positions[3 * other + 2]!;
    return x * x + y * y + z * z;
  };
  /** Square of the widest way between the ends and the middle of a line, which may close or bend back. */
  const widest = (a: number, middle: number, b: number): number =>
    Math.max(apart(a, middle), apart(middle, b), apart(a, b));

  const triangles: Int32Array = new Int32Array(source.length);
  const most: number = 2 *
    Math.max(1, Math.min(rows * columns, source.length / 3));
  const bounds: Float64Array = new Float64Array(6 * most);
  const nodes: Int32Array = new Int32Array(2 * most);
  let made: number = 0;
  /** Corners of triangles that the leaves hold so far. */
  let laid: number = 0;
  const leaf = (
    node: number,
    r0: number,
    r1: number,
    c0: number,
    c1: number,
  ): void => {
    const box: number = 6 * node;
    const from: number = laid / 3;
    for (let a: number = 0; a < 3; ++a) {
      bounds[box + a] = Infinity;
      bounds[box + 3 + a] = -Infinity;
    }
    if (grid.placeSection) {
      let slot: number = from;
      for (let c: number = c0; c < c1; ++c)
        for (let r: number = r0; r < r1; ++r) {
          const i: number = c * rows + r;
          const size: number = starts[i + 1]! - starts[i]!;
          if (size > 0) grid.placeSection(r, c, slot);
          slot += size;
        }
    }
    for (let c: number = c0; c < c1; ++c)
      for (
        let k: number = 3 *
        starts[c * rows +
        r0]!;
        k < 3 * starts[c * rows +
        r1]!;
        ++k
      ) {
        const vertex: number = source[k]!;
        triangles[laid++] = vertex;
        used[vertex] = 1;
        for (let a: number = 0; a < 3; ++a) {
          const p: number = positions[3 * vertex + a]!;
          if (p < bounds[box + a]!) bounds[box + a] = p;
          if (p > bounds[box + 3 + a]!) bounds[box + 3 + a] = p;
        }
      }
    nodes[2 * node] = from;
    nodes[2 * node + 1] = from - laid / 3;
  };
  const split = (
    r0: number,
    r1: number,
    c0: number,
    c1: number,
    count: number,
  ): number => {
    const node: number = made++;
    for (;;) {
      if (count <= 4) {
        leaf(node, r0, r1, c0, c1);
        return node;
      }
      const r: number = (r0 + r1) >> 1;
      const c: number = (c0 + c1) >> 1;
      const across: boolean = r1 - r0 > 1 && (c1 - c0 === 1 ||
        widest(corner(r0, c), corner(r, c), corner(r1, c)) >= widest(corner(r, c0), corner(r, c), corner(r, c1)));
      const head: number = across
        ? countOf(r0, r, c0, c1)
        : countOf(r0, r1, c0, c);
      if (head === 0) {
        if (across) r0 = r;
        else c0 = c;
        continue;
      }
      if (head === count) {
        if (across) r1 = r;
        else c1 = c;
        continue;
      }
      const first: number = across
        ? split(r0, r, c0, c1, head)
        : split(r0, r1, c0, c, head);
      const second: number = across
        ? split(r, r1, c0, c1, count - head)
        : split(r0, r1, c, c1, count - head);
      nodes[2 * node] = first;
      nodes[2 * node + 1] = second;
      for (let a: number = 0; a < 3; ++a) {
        bounds[6 * node +
          a] =
          Math.min(bounds[6 * first + a]!, bounds[6 * second + a]!);
        bounds[6 * node +
          3 +
          a] =
          Math.max(bounds[6 * first + 3 + a]!, bounds[6 * second + 3 + a]!);
      }
      return node;
    }
  };
  split(0, rows, 0, columns, countOf(0, rows, 0, columns));
  let looseCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (used[v] === 0) ++looseCount;
  const loose: Int32Array = new Int32Array(looseCount);
  let li: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (used[v] === 0) loose[li++] = v;
  return {
    triangles,
    bounds: bounds.slice(0, 6 * made),
    nodes: nodes.slice(0, 2 * made),
    loose,
  };
}

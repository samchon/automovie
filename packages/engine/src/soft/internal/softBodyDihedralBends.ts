/*
 * List a sheet's dihedral bends: every lattice edge two triangles share, as a
 * quadruple `[x0, x1, x2, x3]` of particle indices, `x0`–`x1` the shared edge
 * and `x2` and `x3` the vertices opposite it, the layout of Jolt Physics' (MIT)
 * `SoftBodySharedSettings::DihedralBend`.
 *
 * Each cell `(c, r)` is split along its diagonal from `(c, r)` to `(c + 1, r +
 * 1)` into `(c, r), (c + 1, r), (c + 1, r + 1)` and `(c, r), (c + 1, r + 1),
 * (c, r + 1)`. Jolt bends every edge two faces share, diagonals included, so
 * this does too. Cells are visited in row-major order, and each one lists its
 * diagonal, then the interior row edge below it, then the interior column edge
 * to its right. That reaches every shared edge exactly once, in a fixed order.
 * A lattice narrower than two cells on either axis has no shared edge along
 * it; a cord has none at all.
 */
export function softBodyDihedralBends(
  columns: number,
  rows: number,
): Int32Array<ArrayBuffer> {
  const cells: number = Math.max(0, columns - 1) * Math.max(0, rows - 1);
  const rowEdges: number = Math.max(0, columns - 1) * Math.max(0, rows - 2);
  const columnEdges: number = Math.max(0, columns - 2) * Math.max(0, rows - 1);
  const bends: Int32Array<ArrayBuffer> = new Int32Array(
    4 * (cells + rowEdges + columnEdges),
  );
  let at: number = 0;
  function bend(x0: number, x1: number, x2: number, x3: number): void {
    bends[at++] = x0;
    bends[at++] = x1;
    bends[at++] = x2;
    bends[at++] = x3;
  }
  for (let r: number = 0; r + 1 < rows; ++r)
    for (let c: number = 0; c + 1 < columns; ++c) {
      const p: number = r * columns + c;
      // The cell's diagonal, between its two triangles.
      bend(p, p + columns + 1, p + 1, p + columns);
      // The row edge from (c, r + 1) to (c + 1, r + 1), between this cell's
      // second triangle and the first triangle of the cell below.
      if (r + 2 < rows)
        bend(p + columns, p + columns + 1, p, p + 2 * columns + 1);
      // The column edge from (c + 1, r) to (c + 1, r + 1), between this cell's
      // first triangle and the second triangle of the cell to its right.
      if (c + 2 < columns) bend(p + 1, p + columns + 1, p, p + columns + 2);
    }
  return bends;
}

/**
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
  const bends: number[] = [];
  for (let r: number = 0; r + 1 < rows; ++r)
    for (let c: number = 0; c + 1 < columns; ++c) {
      const p: number = r * columns + c;
      // The cell's diagonal, between its two triangles.
      bends.push(p, p + columns + 1, p + 1, p + columns);
      // The row edge from (c, r + 1) to (c + 1, r + 1), between this cell's
      // second triangle and the first triangle of the cell below.
      if (r + 2 < rows)
        bends.push(p + columns, p + columns + 1, p, p + 2 * columns + 1);
      // The column edge from (c + 1, r) to (c + 1, r + 1), between this cell's
      // first triangle and the second triangle of the cell to its right.
      if (c + 2 < columns)
        bends.push(p + 1, p + columns + 1, p, p + columns + 2);
    }
  return Int32Array.from(bends);
}

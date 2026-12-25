import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";

/**
 * Lay a convex sheet out in cells no longer than a given length.
 *
 * Each row of points runs along the first thread from one side of the outline to the
 * other, in equal steps. In a rectangle the columns run along the second thread. In any
 * other outline they lean with its sides, so that no cell is a sliver of another one. A
 * row that begins and ends at one corner is one point.
 *
 * The diagonals change sides from cell to cell, so that no direction is preferred.
 */
export function sheetMesh(
  { outline }: Pick<ISheetForm, "outline">,
  cell: number,
): ISheetMesh {
  const least: number = Math.min(...outline.map((corner) => corner.z));
  const most: number = Math.max(...outline.map((corner) => corner.z));
  const wide: number = Math.max(...outline.map((corner) => corner.x)) -
    Math.min(...outline.map((
    corner,
  ) => corner.x));
  // The corners came through a turn. Those of one side differ by its rounding, and a side
  // of whole cells may be longer by it, which makes no further cell.
  const rounding: number = 64 *
    Number.EPSILON *
    Math.max(1, ...outline.map((
    { x, z },
  ) => Math.max(Math.abs(x), Math.abs(z))));
  const corners: readonly IAutoMovieVector3[] = outline.map((corner) => ({
    ...corner,
    z: corner.z - least <= rounding
      ? least
      : most - corner.z <= rounding
        ? most
        : corner.z,
  }));
  const rows: number = Math.max(1, Math.ceil((most - least - rounding) / cell));
  const columns: number = Math.max(1, Math.ceil((wide - rounding) / cell));
  const points: IAutoMovieVector3[] = [];
  const starts: { readonly first: number; readonly single: boolean }[] = [];
  for (let row: number = 0; row <= rows; ++row) {
    const z: number = row === rows
      ? most
      : least + ((most - least) * row) / rows;
    const [low, high] = chordAt(corners, z);
    const single: boolean = high - low <= rounding;
    starts.push({ first: points.length, single });
    for (let column: number = 0; column <= (single ? 0 : columns); ++column)
      points.push({ x: low + ((high - low) * column) / columns, y: 0, z });
  }
  const at = (row: number, column: number): number => starts[row]!.first +
    (starts[row]!.single ? 0 : column);
  const triangles: number[] = [];
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column) {
      const a: number = at(row, column);
      const b: number = at(row, column + 1);
      const c: number = at(row + 1, column + 1);
      const d: number = at(row + 1, column);
      const halves: readonly (readonly [number, number, number])[] = (row + column) % 2 === 0
        ? [
            [a, b, c],
            [a, c, d],
          ]
        : [
            [a, b, d],
            [b, c, d],
          ];
      for (const [i, j, k] of halves)
        if (i !== j && j !== k && k !== i) triangles.push(i, j, k);
    }
  return { points, triangles: Uint32Array.from(triangles) };
}

/** The triangles of a sheet, laid in its middle plane. */
interface ISheetMesh {
  /** Its points as `x` along the first thread and `z` across it. `y` is 0. */
  readonly points: readonly IAutoMovieVector3[];

  /** Three point numbers for each triangle. */
  readonly triangles: Uint32Array;
}

/** Where a line across a convex outline enters it and leaves it. */
function chordAt(
  corners: readonly IAutoMovieVector3[],
  z: number,
): readonly [number, number] {
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const [index, a] of corners.entries()) {
    const b: IAutoMovieVector3 = corners[(index + 1) % corners.length]!;
    if (Math.min(a.z, b.z) > z || Math.max(a.z, b.z) < z) continue;
    const ends: readonly number[] = a.z === b.z
      ? [a.x, b.x]
      : [a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)];
    low = Math.min(low, ...ends);
    high = Math.max(high, ...ends);
  }
  return [low, high];
}

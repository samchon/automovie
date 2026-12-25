import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";
import type { ISheetMesh } from "./ISheetMesh";

/**
 * Triangulate a convex sheet outline into cells no longer than `cell`.
 *
 * Each row of points runs along the first thread (`x`) from one side of the outline to the
 * other in equal steps. In a rectangle the columns run along the second thread (`z`); in any
 * other convex outline they lean with the sides so that no cell becomes a sliver. A row that
 * begins and ends at a single corner collapses to one point. Diagonals alternate direction from
 * cell to cell so no bend direction is preferred.
 *
 * @param form Sheet outline in its middle plane.
 * @param cell Maximum target cell edge length, metres.
 */
export function sheetMesh(
  { outline }: Pick<ISheetForm, "outline">,
  cell: number,
): ISheetMesh {
  const least: number = Math.min(
    ...outline.map((corner: IAutoMovieVector3): number => corner.z),
  );
  const most: number = Math.max(
    ...outline.map((corner: IAutoMovieVector3): number => corner.z),
  );
  const wide: number =
    Math.max(...outline.map((corner: IAutoMovieVector3): number => corner.x)) -
    Math.min(...outline.map((corner: IAutoMovieVector3): number => corner.x));
  // Corners arrive after rigid rotation; 64 ULPs of coordinate magnitude absorbs rotation
  // rounding so a side of exact integer cell multiples does not spawn an extra sliver row.
  const rounding: number =
    64 *
    Number.EPSILON *
    Math.max(
      1,
      ...outline.map(({ x, z }: IAutoMovieVector3): number =>
        Math.max(Math.abs(x), Math.abs(z)),
      ),
    );
  const corners: readonly IAutoMovieVector3[] = outline.map(
    (corner: IAutoMovieVector3): IAutoMovieVector3 => ({
      ...corner,
      z:
        corner.z - least <= rounding
          ? least
          : most - corner.z <= rounding
            ? most
            : corner.z,
    }),
  );
  const rows: number = Math.max(1, Math.ceil((most - least - rounding) / cell));
  const columns: number = Math.max(1, Math.ceil((wide - rounding) / cell));
  const points: IAutoMovieVector3[] = [];
  const starts: { readonly first: number; readonly single: boolean }[] = [];
  for (let row: number = 0; row <= rows; ++row) {
    const z: number =
      row === rows ? most : least + ((most - least) * row) / rows;
    const [low, high] = chordAt(corners, z);
    const single: boolean = high - low <= rounding;
    starts.push({ first: points.length, single });
    for (let column: number = 0; column <= (single ? 0 : columns); ++column)
      points.push({ x: low + ((high - low) * column) / columns, y: 0, z });
  }
  const at = (row: number, column: number): number =>
    starts[row]!.first + (starts[row]!.single ? 0 : column);
  const triangles: number[] = [];
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column) {
      const a: number = at(row, column);
      const b: number = at(row, column + 1);
      const c: number = at(row + 1, column + 1);
      const d: number = at(row + 1, column);
      const halves: readonly (readonly [number, number, number])[] =
        (row + column) % 2 === 0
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

/** Where a line of constant `z` enters and leaves a convex outline. */
function chordAt(
  corners: readonly IAutoMovieVector3[],
  z: number,
): readonly [number, number] {
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const [index, a] of corners.entries()) {
    const b: IAutoMovieVector3 = corners[(index + 1) % corners.length]!;
    if (Math.min(a.z, b.z) > z || Math.max(a.z, b.z) < z) continue;
    const ends: readonly number[] =
      a.z === b.z
        ? [a.x, b.x]
        : [a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)];
    low = Math.min(low, ...ends);
    high = Math.max(high, ...ends);
  }
  return [low, high];
}

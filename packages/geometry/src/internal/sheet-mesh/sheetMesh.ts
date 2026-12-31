import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";
import type { ISheetLevels } from "./ISheetLevels";
import type { ISheetMesh } from "./ISheetMesh";
import { chordAt } from "./chordAt";
import { divideSpan } from "./divideSpan";

/**
 * Triangulate a convex outline with target thread spacing `cell`. Diagonals can be longer.
 *
 * Each row of points runs along the first thread (`x`) from one side of the outline to the
 * other in equal steps. In a rectangle the columns run along the second thread (`z`); in any
 * other convex outline they lean with the sides so that no cell becomes a sliver. A row that
 * begins and ends at a single corner collapses to one point. Diagonals alternate direction from
 * cell to cell so no bend direction is preferred.
 *
 * @param form Sheet outline in its middle plane.
 * @param cell Maximum target cell edge length, metres.
 * @param levels Lines across the whole outline that become a row or a column. The steps are equal
 *   between two of them. Without any they are equal over the whole outline.
 */
export function sheetMesh(
  { outline }: Pick<ISheetForm, "outline">,
  cell: number,
  levels: ISheetLevels = { x: [], z: [] },
): ISheetMesh {
  const least: number = Math.min(
    ...outline.map((corner: IAutoMovieVector3): number => corner.z),
  );
  const most: number = Math.max(
    ...outline.map((corner: IAutoMovieVector3): number => corner.z),
  );
  const left: number = Math.min(
    ...outline.map((corner: IAutoMovieVector3): number => corner.x),
  );
  const right: number = Math.max(
    ...outline.map((corner: IAutoMovieVector3): number => corner.x),
  );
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
  const heights: readonly number[] = divideSpan(
    least,
    most,
    levels.z,
    cell,
    rounding,
  );
  const places: readonly number[] = divideSpan(
    left,
    right,
    levels.x,
    cell,
    rounding,
  );
  const rows: number = heights.length - 1;
  const columns: number = places.length - 1;
  const points: IAutoMovieVector3[] = [];
  const starts: { readonly first: number; readonly single: boolean }[] = [];
  for (const z of heights) {
    const [low, high] = chordAt(corners, z);
    const single: boolean = high - low <= rounding;
    starts.push({ first: points.length, single });
    for (let column: number = 0; column <= (single ? 0 : columns); ++column)
      points.push({
        x:
          levels.x.length > 0
            ? places[column]!
            : low + ((high - low) * column) / columns,
        y: 0,
        z,
      });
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

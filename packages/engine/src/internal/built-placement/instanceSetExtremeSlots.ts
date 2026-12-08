import type {
  IAutoMovieInstanceSetDesign,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGridLayout } from "./IGridLayout";
import { gridExtremeCells } from "./gridExtremeCells";

/*
 * The set-local points that can carry a deterministic layout's extremes.
 *
 * A rotated point set's world box is the box of its convex hull's corners, so a
 * lattice needs its corners rather than its slots. The last row of a grid may
 * be short, which is why the corner list is not simply four: the hull then has
 * the full rows' far corner and the short row's own end, and taking the full
 * rectangle instead would report a column of slate nobody laid. A lattice's top
 * layer reuses the full layer's corners; the heading turns only about the
 * vertical, so the full layer below already sets the horizontal extent.
 */
export function instanceSetExtremeSlots(
  set: IAutoMovieInstanceSetDesign,
  layout: IGridLayout,
): IAutoMovieVector3[] {
  const perLayer: number = layout.rows * layout.columns;
  const layers: number =
    layout.kind === "lattice" ? Math.ceil(set.count / perLayer) : 1;
  const withinLayer: number =
    layers > 1 ? perLayer : Math.min(set.count, perLayer);
  const top: number =
    layout.kind === "lattice" ? (layers - 1) * layout.spacing.y : 0;
  const heights: number[] = top === 0 ? [0] : [0, top];
  return gridExtremeCells(withinLayer, layout.columns).flatMap(
    (cell: { column: number; row: number }): IAutoMovieVector3[] =>
      heights.map(
        (y: number): IAutoMovieVector3 => ({
          x: (cell.column - (layout.columns - 1) / 2) * layout.spacing.x,
          y,
          z: cell.row * layout.spacing.z,
        }),
      ),
  );
}

import type {
  IAutoMoviePopulationLayoutGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One place of a lattice, counted in the order in which its members fill it. */
export function gridPlace(
  layout: Omit<IAutoMoviePopulationLayoutGrid, "outline" | "dressing">,
  index: number,
): IAutoMovieVector3 {
  const { rows, columns, layers = 1, spacing, order, rowShift, stagger = 0 } =
    layout;
  const perLayer: number = rows * columns;
  // One layer goes on past its last row or column, more go on upwards.
  const layer: number = layers > 1 ? Math.floor(index / perLayer) : 0;
  const within: number = index - layer * perLayer;
  const row: number =
    order === "columns" ? within % rows : Math.floor(within / columns);
  const column: number =
    order === "columns" ? Math.floor(within / rows) : within % columns;
  return {
    x:
      (column - (columns - 1) / 2) * spacing.x +
      row * (rowShift?.x ?? 0) +
      (row % 2) * stagger,
    y: layer * (spacing.y ?? 0) + row * (rowShift?.y ?? 0),
    z: row * spacing.z,
  };
}

import { CORD_GRID_CELL_LIMIT } from "./CORD_GRID_CELL_LIMIT";

/** Enumerate the nearby cells of a live source along one axis. */
export function cordCellNeighbours(centre: number, cells: number[]): void {
  const magnitude: number = Math.abs(centre);
  if (magnitude < CORD_GRID_CELL_LIMIT - 2) {
    cells.length = 3;
    cells[0] = centre - 1;
    cells[1] = centre;
    cells[2] = centre + 1;
    return;
  }
  cells.length = 0;
  // Frozen cells are below the limit. At the fringe, allow two extra cells
  // for rounded midpoint and quotient arithmetic before excluding the axis.
  if (magnitude <= CORD_GRID_CELL_LIMIT + 3)
    for (let offset: number = -3; offset <= 3; ++offset)
      cells.push(centre + offset);
}

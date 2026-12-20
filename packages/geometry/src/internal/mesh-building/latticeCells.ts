import { AutoMovieGeometryMeshWeldGrid } from "../../constants/AutoMovieGeometryMeshWeldGrid";

/**
 * The shared weld lattice cell of a local coordinate, or null when the cell
 * index leaves the exact integer range.
 */
export function latticeCells(value: number): number | null {
  const cells: number = Math.round(value * AutoMovieGeometryMeshWeldGrid);
  return Number.isSafeInteger(cells) ? cells : null;
}

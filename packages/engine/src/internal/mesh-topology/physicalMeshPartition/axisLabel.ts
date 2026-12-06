import { AutoMovieEngineMeshWeldGrid } from "../../../constants/AutoMovieEngineMeshWeldGrid";

/**
 * Label one coordinate by its nanometre grid index, or by its exact value
 * once that index leaves the safe integers.
 */
export function axisLabel(coordinate: number): string {
  const rounded: number = Math.round(coordinate * AutoMovieEngineMeshWeldGrid);
  return Math.abs(rounded) <= Number.MAX_SAFE_INTEGER
    ? String(rounded || 0)
    : `=${coordinate}`;
}

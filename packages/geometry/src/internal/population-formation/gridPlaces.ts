import type {
  IAutoMoviePopulationLayoutGrid,
  IAutoMovieVector2,
} from "@automovie/interface";

import { pointInPolygon } from "../planar-outline/pointInPolygon";
import { gridPlace } from "./gridPlace";

/**
 * The places of a lattice that lie within its outline, border included, in the
 * order in which the members fill them; null for a lattice without an outline.
 */
export function gridPlaces(
  layout: IAutoMoviePopulationLayoutGrid,
): number[] | null {
  const { outline, rows, columns, layers = 1 } = layout;
  if (outline === undefined) return null;
  const ring: IAutoMovieVector2[] = outline.map(({ x, z }) => ({ x, y: z }));
  const places: number[] = [];
  for (let index: number = 0; index < rows * columns * layers; ++index) {
    const { x, z } = gridPlace(layout, index);
    if (pointInPolygon({ x, y: z }, ring)) places.push(index);
  }
  return places;
}

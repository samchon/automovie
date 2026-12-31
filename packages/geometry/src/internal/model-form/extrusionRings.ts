import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { offsetOutline } from "../planar-outline/offsetOutline";
import { gridHoles } from "./gridHoles";
import { outlinePoints } from "./outlinePoints";
import { rectangularHoles } from "./rectangularHoles";

/**
 * The rings of an extrusion with its wall drawn out: a closed wall leaves an
 * opening within its outline, and an open one comes back along its inner side. The
 * declared edges keep their numbers.
 */
export function extrusionRings(
  shape: IAutoMovieModelShapeExtrusion,
): Omit<IAutoMovieModelShapeExtrusion, "wall"> {
  const { wall, rectangularHoles: openings, holeGrid, ...solid } = shape;
  if (openings?.length || holeGrid) {
    if (wall) throw new RangeError("An extrusion has either a wall or holes");
    return { ...solid, holes: [
      ...(solid.holes ?? []),
      ...(openings?.length ? rectangularHoles(openings) : []),
      ...(holeGrid ? gridHoles(holeGrid) : []),
    ] };
  }
  if (wall === undefined) return solid;
  if (shape.holes?.length)
    throw new RangeError("An extrusion has either a wall or holes");
  if (wall.thickness <= 0)
    throw new RangeError("A wall needs a positive thickness");
  const points: IAutoMovieVector2[] = outlinePoints(shape.outer);
  const inner: IAutoMovieVector2[] | null = offsetOutline(
    wall.open || measurePlanarArea(points) > 0 ? points : [...points].reverse(),
    wall.thickness,
    wall.open ?? false,
  );
  if (inner === null)
    throw new RangeError(`A wall of ${wall.thickness} m leaves no room within its outline`);
  return wall.open
    ? { ...solid, outer: [...shape.outer, ...inner.reverse()] }
    : { ...solid, holes: [inner] };
}

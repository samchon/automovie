import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { offsetOutline } from "../planar-outline/offsetOutline";
import { outlinePoints } from "./outlinePoints";

/**
 * The rings of an extrusion with its wall drawn out: a closed wall leaves an
 * opening within its outline, and an open one comes back along its inner side. The
 * declared edges keep their numbers.
 */
export function extrusionRings(
  shape: IAutoMovieModelShapeExtrusion,
): Omit<IAutoMovieModelShapeExtrusion, "wall"> {
  const { wall, ...solid } = shape;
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

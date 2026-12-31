import type {
  IAutoMovieGeometry,
  IAutoMovieModelShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ringProfileRadius } from "../model-form/ringProfileRadius";
import { restExtent } from "../model-runtime/restExtent";
import type { IFinishCell } from "./IFinishCell";
import type { IRoundWall } from "./IRoundWall";
import { roundWall } from "./roundWall";

/**
 * Measure the box round a solid. A round shape has straight sides and may cover an arc, so
 * its own radii tell how wide its circle is.
 *
 * @param pieces The cells of the solid in the frame of the drawing.
 * @param shape The shape whose frame that is, if the pieces are all of it.
 * @param wall Thickness of the wall that the shape was stated with, if it is an extrusion.
 */
export function measureFinishCell(
  pieces: readonly { readonly geometry: IAutoMovieGeometry; readonly transform: IAutoMovieTransform | null }[],
  shape?: IAutoMovieModelShape,
  wall?: number,
): IFinishCell {
  const { min, max } = restExtent(pieces);
  const middle: IAutoMovieVector3 = {
    x: (min.x + max.x) / 2,
    y: (min.y + max.y) / 2,
    z: (min.z + max.z) / 2,
  };
  const half: IAutoMovieVector3 = {
    x: (max.x - min.x) / 2,
    y: (max.y - min.y) / 2,
    z: (max.z - min.z) / 2,
  };
  if (!shape) return { half, middle };
  const radii: Readonly<Record<"x" | "z", number>> | null = radiiOf(shape);
  return radii === null
    ? { half, middle, shape, ...(wall !== undefined && { wall }) }
    : {
        half: { x: radii.x, y: half.y, z: radii.z },
        middle: { x: 0, y: middle.y, z: 0 },
        shape,
      };
}

function radiiOf(
  shape: IAutoMovieModelShape,
): Readonly<Record<"x" | "z", number>> | null {
  if (shape.type === "ring")
    return round(ringProfileRadius(shape.profile));
  if (shape.type === "torus") return round(shape.radius + shape.tube);
  if (shape.type === "ellipsoid" || shape.type === "dome") return shape.radii;
  const wall: IRoundWall | undefined = roundWall(shape);
  return wall
    ? {
        x: Math.max(...wall.outer.map(({ x }) => x)),
        z: Math.max(...wall.outer.map(({ z }) => z)),
      }
    : null;
}

function round(radius: number): Readonly<Record<"x" | "z", number>> {
  return { x: radius, z: radius };
}

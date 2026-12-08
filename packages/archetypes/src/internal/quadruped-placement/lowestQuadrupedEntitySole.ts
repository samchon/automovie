import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { QUADRUPED_ENTITY_IDENTITY } from "./QUADRUPED_ENTITY_IDENTITY";
import { QUADRUPED_ENTITY_LEVEL } from "./QUADRUPED_ENTITY_LEVEL";

/**
 * The lowest point of a bar's lower end at rest: the end's centre, moved by a
 * capsule's cap radius straight down, or for a tilted cylinder to the point of
 * its end rim that sits lowest, so a standing animal's sole is the point on
 * the floor. An upright cylinder's end is level, every point of it lowest, and
 * its sole is the end's centre on the bar's axis: a half turn's quaternion
 * leaves its axis a rounding of about 1e-16 off vertical, whose direction
 * would otherwise pick a rim point a whole radius off the axis, the same way
 * for a left and a right paw.
 * @param part The bar whose end is read.
 * @param end The centre of the bar's lower end, in the model's frame.
 * @returns The end's lowest point, in the model's frame.
 */
export function lowestQuadrupedEntitySole(
  part: IAutoMovieModelPart,
  end: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (part.geometry.type !== "primitive") return end;
  const shape: IAutoMoviePrimitiveGeometry = part.geometry;
  if (shape.shape.type === "capsule")
    return { x: end.x, y: end.y - shape.shape.radius, z: end.z };
  if (shape.shape.type !== "cylinder") return end;
  // A part without a transform sits at its attachment's identity.
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    part.transform?.rotation ?? QUADRUPED_ENTITY_IDENTITY.rotation,
    { x: 0, y: 1, z: 0 },
  );
  // The rim's lowest point lies along down's part across the bar's axis.
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    { x: 0, y: -1, z: 0 },
    AutoMovieEngineVector3.scale(axis, -axis.y),
  );
  const length: number = AutoMovieEngineVector3.length(across);
  return length <= QUADRUPED_ENTITY_LEVEL
    ? end
    : AutoMovieEngineVector3.add(
        end,
        AutoMovieEngineVector3.scale(across, shape.shape.radius / length),
      );
}

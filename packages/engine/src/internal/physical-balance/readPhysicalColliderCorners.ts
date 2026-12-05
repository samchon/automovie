import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/**
 * Read a shape's corner vertices in its segment's frame.
 *
 * A hull's points and a box's eight corners are exact; a rounded shape has
 * none.
 */
export function readPhysicalColliderCorners(
  shape: IAutoMoviePhysicalShape,
): readonly IAutoMovieVector3[] | undefined {
  if (shape.kind === "box" || shape.kind === "hull")
    return AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(LOCAL).points;
  return undefined;
}

/** The identity pose that reads a shape in its own frame. */
const LOCAL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

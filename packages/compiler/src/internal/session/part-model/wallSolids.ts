import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import { rigidFrame } from "../../rig-reading/rigidFrame";

/**
 * Take from the fixed things of a layout the wall that holds an opening.
 *
 * These are the solids that lie within the thickness of the wall, so a floor or a ceiling, which
 * leads away from it, is none of them. Whoever goes through the opening may stand on that floor.
 */
export function wallSolids(
  {
    worldFrame,
    wallThickness,
  }: Pick<
    IAutoMovieGeometryPartSpaceCompiled.IOpening,
    "worldFrame" | "wallThickness"
  >,
  anchored: readonly IAutoMovieEnvironmentCollisionShape[],
): readonly IAutoMovieRigSolid[] {
  const toWall: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
    rigidFrame(worldFrame),
  );
  const half: number = wallThickness / 2 + ROUNDING;
  return anchored
    .map((shape) => AutoMovieKinematicsRigMaking.solid(shape, ""))
    .filter((solid) => {
      if (
        solid.kind === "terrain" ||
        solid.kind === "mesh" ||
        solid.kind === "cylinder"
      )
        return false;
      const { min, max } =
        AutoMovieGeometryPhysics.preparePhysicalShapeBounds(solid)(toWall);
      return min.z >= -half && max.z <= half;
    });
}

/** Metres by which the frame of a wall and the frame of its pieces may differ by rounding. */
const ROUNDING: number = 1e-9;

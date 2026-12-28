import {
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { rigidFrame } from "../../rig-reading/rigidFrame";
import type { IBoundedSolid } from "./IBoundedSolid";

/**
 * Take from the pre-prepared fixed solids of a layout the wall that holds an opening.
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
  anchored: readonly IBoundedSolid<IAutoMovieRigSolid>[],
): readonly IAutoMovieRigSolid[] {
  const toWall: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
    rigidFrame(worldFrame),
  );
  const half: number = wallThickness / 2 + ROUNDING;
  const result: IAutoMovieRigSolid[] = [];
  for (const { solid, bounds } of anchored) {
    const { min, max } = bounds(toWall);
    if (min.z >= -half && max.z <= half) result.push(solid);
  }
  return result;
}

/** Metres by which the frame of a wall and the frame of its pieces may differ by rounding. */
const ROUNDING: number = 1e-9;

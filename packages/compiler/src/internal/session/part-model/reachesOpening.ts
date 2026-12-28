import {
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { rigidFrame } from "../../rig-reading/rigidFrame";
import type { IBoundedSolid } from "./IBoundedSolid";

/** Tell whether the bounds of a pre-prepared solid in the world reach into the hole that an opening cuts. */
export function reachesOpening(
  {
    worldFrame,
    wallThickness,
    cut,
  }: Pick<
    IAutoMovieGeometryPartSpaceCompiled.IOpening,
    "worldFrame" | "wallThickness" | "cut"
  >,
): (item: IBoundedSolid<IAutoMoviePhysicalShape>) => boolean {
  const toWall = AutoMovieGeometryRigidTransform.inverse(rigidFrame(worldFrame));
  let left: number = Infinity;
  let right: number = -Infinity;
  let bottom: number = Infinity;
  let top: number = -Infinity;
  for (let i: number = 0; i < cut.length; ++i) {
    const [x, y] = cut[i]!;
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < bottom) bottom = y;
    if (y > top) top = y;
  }
  const half: number = wallThickness / 2;
  return ({ bounds }) => {
    const { min, max } = bounds(toWall);
    return (
      min.x < right &&
      max.x > left &&
      min.y < top &&
      max.y > bottom &&
      min.z < half &&
      max.z > -half
    );
  };
}

import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { rigidFrame } from "../../rig-reading/rigidFrame";

/**
 * Conservative XY pad ratio enclosing the 24-gon circumscription (`1 / cos(pi / 24) - 1 < 0.0087`)
 * used by `projectPhysicalShapeToXY` for spherical and capsule silhouettes.
 */
const ROUND_PAD_RATIO: number = 0.01;

/**
 * Keep only placed space solids whose XY projection in the opening's wall frame can
 * overlap its passage, regardless of how far the opening's own leaves swing in Z.
 */
export function openingBlockers(
  {
    worldFrame,
    basePassage,
  }: Pick<IAutoMovieGeometryPartSpaceCompiled.IOpening, "worldFrame" | "basePassage">,
  solids: readonly IAutoMoviePhysicalShape[],
): readonly IAutoMoviePhysicalShape[] {
  if (solids.length === 0 || basePassage.length === 0) return [];
  const toWall = AutoMovieGeometryRigidTransform.inverse(rigidFrame(worldFrame));
  let left: number = Infinity;
  let right: number = -Infinity;
  let bottom: number = Infinity;
  let top: number = -Infinity;
  for (const [x, y] of basePassage) {
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < bottom) bottom = y;
    if (y > top) top = y;
  }
  return solids.filter((solid) => {
    const { min, max } =
      AutoMovieGeometryPhysics.preparePhysicalShapeBounds(solid)(toWall);
    const pad: number =
      solid.kind === "sphere" || solid.kind === "capsule"
        ? solid.radius * ROUND_PAD_RATIO
        : 0;
    return (
      min.x - pad < right &&
      max.x + pad > left &&
      min.y - pad < top &&
      max.y + pad > bottom
    );
  });
}

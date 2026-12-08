import {
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { createWardrobeRefusal } from "../createWardrobeRefusal";
import type { IHeadFootprint } from "./IHeadFootprint";

/** Read the aperture-plane footprint and the farthest point along its normal. */
export function readHead(
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  aperture: IAutoMovieRigidTransform,
): IHeadFootprint {
  const relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(aperture);
  const out: IHeadFootprint = { halfWidth: 0, halfHeight: 0, high: -Infinity };
  for (const { bone, shapes, pose } of colliders) {
    if (bone !== "head") continue;
    const at: IAutoMovieRigidTransform = relative(pose);
    for (const shape of shapes) {
      const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
        AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(at);
      out.halfWidth = Math.max(out.halfWidth, -min.x, max.x);
      out.halfHeight = Math.max(out.halfHeight, -min.y, max.y);
      out.high = Math.max(out.high, max.z);
    }
  }
  if (out.high === -Infinity)
    throw createWardrobeRefusal("opening", "head", "the body needs displayed head colliders");
  return out;
}

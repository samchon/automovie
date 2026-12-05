import { IAutoMovieSkeleton, type IAutoMovieResolvedBone } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

import type { IRestVerticalSpanResult } from "./IRestVerticalSpanResult";

/**
 * The rig's rest-pose vertical extent: `height` drives the root-motion scale,
 * `floor` is the world Y its lowest bone sits at, the ground plane the contact
 * pass judges stance against, so a rig authored with its feet above the origin
 * is still detected as standing on something.
 */
export function restVerticalSpan(
  skeleton: IAutoMovieSkeleton,
): IRestVerticalSpanResult {
  const resolved: IAutoMovieResolvedBone[] =
    AutoMovieEngineKinematics.prepareResolvePose(skeleton)({
      skeleton: skeleton.id,
      root: null,
      joints: [],
    });
  if (resolved.length === 0) return { floor: 0, height: 0 };
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  for (const bone of resolved) {
    minY = Math.min(minY, bone.worldPosition.y);
    maxY = Math.max(maxY, bone.worldPosition.y);
  }
  return { floor: minY, height: maxY - minY };
}

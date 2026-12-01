import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A region's world point on resolved bones.
 * Parameter body: The body.
 * Parameter bones: Its resolved bones.
 * Parameter name: The region.
 * Returns: World metres.
 * A `parameter` refusal on `carry` when the rig lacks
 * the region's bone.
 */
export function humanCarriedCouplingPoseRegion(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  name: AutoMovieHumanoidRegion,
): IAutoMovieVector3 {
  const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
    body.surfaces.regions[name];
  const bone: IAutoMovieResolvedBone | undefined = bones.get(frame.bone);
  if (bone === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "carry",
      value: name,
      reason: `the rig has no bone ${frame.bone} for the region ${name}`,
      fix: "carry on a body of the canonical humanoid rig",
    });
  return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
    frame,
    bone,
  );
}

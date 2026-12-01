import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanTrunkResolve } from "./prepareHumanTrunkResolve";

/*
 * Prepare one fixed region's world point for changing authored postures.
 * Parameter body: The unchanged body owning the actual region and canonical rig.
 * Parameter region: The fixed trunk/head/hip region; limb goals remain ignored.
 * Returns: A fresh world-metre point reader, optionally borrowing its current
 * synchronous operation's exact FK workspace.
 */
export function prepareHumanTrunkPoint(
  body: IAutoMovieMotionHumanBody,
  region: AutoMovieHumanoidRegion,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
) => IAutoMovieVector3 {
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[region];
  const read: (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    prepareHumanTrunkResolve(body, new Set([frame.bone]));
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IAutoMovieVector3 => {
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = read(
      posture,
      resolution,
    );
    return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
      frame,
      bones.get(frame.bone)!,
    );
  };
}

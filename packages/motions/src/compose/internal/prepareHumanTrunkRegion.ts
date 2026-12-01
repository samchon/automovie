import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanTrunkResolve } from "./prepareHumanTrunkResolve";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";
import { humanTrunkSurfaceOf } from "./humanTrunkSurfaceOf";

/*
 * Prepare one fixed anatomical region for changing authored postures.
 * Parameter body: The unchanged body owning the region and canonical rig.
 * Parameter region: The fixed trunk/head/hip region; limb goals remain ignored.
 * Returns: Its actual world point and normal reader, optionally borrowing the
 * current operation's exact FK workspace.
 */
export function prepareHumanTrunkRegion(
  body: IAutoMovieMotionHumanBody,
  region: AutoMovieHumanoidRegion,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
) => IHumanTrunkSurface {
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
  ): IHumanTrunkSurface => {
    return humanTrunkSurfaceOf(frame, read(posture, resolution).get(frame.bone)!);
  };
}

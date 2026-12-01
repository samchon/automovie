import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { resolveHumanTrunk } from "./resolveHumanTrunk";
import { humanTrunkSurfaceOf } from "./humanTrunkSurfaceOf";

/*
 * A trunk or head region's world point and outward normal on a posture.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter region: A region riding the trunk, the head or the hips (not a limb
 * below the hip or shoulder).
 * Parameter resolution: Optional exact reader or supplier borrowed from this
 * synchronous parent evaluation.
 * Returns: The point (metres) and the unit normal.
 */
export function humanTrunkRegion(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  region: AutoMovieHumanoidRegion,
  resolution?: IAutoMoviePoseResolution.ISource,
): IAutoMovieMotionHumanTrunk.IRegionResult {
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[region];
  return humanTrunkSurfaceOf(
    frame,
    resolveHumanTrunk(body, posture, undefined, resolution, new Set([frame.bone])).get(
      frame.bone,
    )!,
  );
}

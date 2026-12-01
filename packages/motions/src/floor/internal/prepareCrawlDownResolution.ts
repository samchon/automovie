import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * Prepare fixed ROM and FK metadata for one crawl-descent state search. The
 * caller releases these readers when that synchronous search ends; each posture
 * still undergoes complete canonical projection and fitting.
 * Parameter body: The unchanged body of the descent.
 * Returns: Actual shoulder, knee, full-pose and mass-centre readers for current
 * candidates.
 */
export function prepareCrawlDownResolution(
  body: IAutoMovieMotionHumanBody,
): IReading {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const projection: IAutoMovieMotionHumanPosture.Projection =
    body.projection;
  const shoulders: IHumanPoseBones = preparePoseBones(
    body,
    HUMAN_BONES_SHOULDERS,
  );
  const knees: IHumanPoseBones = preparePoseBones(
    body,
    KNEES,
  );

  /*
   * Project and fit each actual candidate before reading its requested frames.
   */
  function pose(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    return resolveHumanPosture(body, posture, undefined, undefined, resolution).pose;
  }
  return {
    shoulders: (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
      const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = shoulders(
        pose(posture),
        resolution(),
      );
      return AutoMovieEngineVector3.lerp(
        bones.get("leftUpperArm")!.worldPosition,
        bones.get("rightUpperArm")!.worldPosition,
        0.5,
      );
    },
    knees: (
      posture: IAutoMovieMotionHumanPosture,
    ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> => knees(pose(posture), resolution()),
    pose,
  };
}

/*
 * Actual canonical observations used during one synchronous crawl-descent
 * solve.
 */
interface IReading {
  /*
   * The current two shoulders' midpoint, world metres.
   */
  shoulders(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3;

  /*
   * The current two knee frames after the original complete limb/digit solve.
   */
  knees(posture: IAutoMovieMotionHumanPosture): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;

  /*
   * The current complete canonical pose, for the solved arms at hands-down.
   */
  pose(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose;
}

/*
 * The sitting-back contact predicate observes only the two knee frames.
 */
const KNEES: ReadonlySet<AutoMovieHumanoidBone> =
  new Set<AutoMovieHumanoidBone>(["leftLowerLeg", "rightLowerLeg"]);

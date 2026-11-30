import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { seated } from "./seated";
import type { seatedHandsThighs } from "./seatedHandsThighs";

/*
 * Keep a rise's planted legs reachable before resting its hands on the same
 * lowered body's thighs or armrests. Both phases use this owner so their actual
 * hip and hand observations can borrow one synchronous FK workspace; current
 * joints and limb fits still run normally.
 * Parameter body: The unchanged body for this evaluation.
 * Parameter posture: The current authored root, trunk and planted leg goals.
 * Parameter rests: Optional world-metre armrest points, otherwise thighs.
 * Parameter yaw: The seat heading, degrees about +Y.
 * Parameter share: The existing hand-rest progress; endpoint rules belong to
 * seated.rested.
 * Parameter resolution: Optional parent FK source, released with this call.
 * Parameter projection: Optional genuine parent ROM source, released with this
 * call.
 * Parameter kept: Each palm's slide along its thigh the rise keeps from where
 * it rested (`seated.entered`), so a bearing hand stays where it rests as the
 * trunk leans over it.
 * Parameter palms: The flat palms and the thigh skin the rise prepared once
 * (`prepareSeatedPalms`): the palm's reach is its flat shape's alone and the
 * skin rides its thigh, so no read measures either again.
 * Returns: The same canonical lowered and hand-rested posture as the two
 * original operations.
 */
export function riseRested(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  rests: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> | undefined,
  yaw: number,
  share: number,
  resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  projection?: ReturnType<typeof prepareHumanPostureProjection>,
  kept?: seatedHandsThighs.Slides,
  palms?: seatedHandsThighs.PalmRests,
): IAutoMovieMotionHumanPosture {
  if (share <= 0)
    return lowerHumanPosture(body, posture, undefined, resolution);
  const read: ReturnType<typeof prepareHumanPoseResolution> =
    prepareHumanPoseResolution(resolution);
  const project: ReturnType<typeof prepareHumanPostureProjection> =
    projection ?? prepareHumanPostureProjection(body);
  return seated.rested(
    body,
    lowerHumanPosture(body, posture, undefined, read),
    rests,
    yaw,
    share,
    read,
    project,
    kept,
    palms,
  );
}

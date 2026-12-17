import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { preparePoint as humanHandPreparePoint } from "../hand-placement/human-hand/preparePoint";
import { prepareStrikingHeldDeviation } from "../striking-held/prepareStrikingHeldDeviation";
import { prepareStrikingHeldGoal } from "../striking-held/prepareStrikingHeldGoal";
import type { IGraspDemand } from "./IGraspDemand";

/**
 * Prepare the demanded tool pose for a family of roll frames.
 *
 * Bind the tool offsets and hanging bend at the demanded posture. Each
 * frame keeps its own contact goal and fresh limits, judged against both
 * working points and the demand's minimum stray. The posture resolver
 * still couples a support hand to the arm when required.
 */
export function prepareGraspDemandFrames(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  demand: Omit<IGraspDemand, "frame">,
  bend: IAutoMovieVector3,
) => (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
) => IAutoMovieMotionHumanGrasp.IKey {
  const hand: number = AutoMovieCoreBoneIndex[`${side}Hand`];
  const socket: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
  )().point;
  const point: ReturnType<typeof humanHandPreparePoint> =
    humanHandPreparePoint(body, side, "grip");
  return (
    demand: Omit<IGraspDemand, "frame">,
    bend: IAutoMovieVector3,
  ): ((
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  ) => IAutoMovieMotionHumanGrasp.IKey) => {
    const goal: ReturnType<typeof prepareStrikingHeldGoal> =
      prepareStrikingHeldGoal({ body }, demand.tool, demand.back);
    const strayed: ReturnType<typeof prepareStrikingHeldDeviation> =
      prepareStrikingHeldDeviation(demand.tool, demand.back);
    // A rigid hand-to-site transform preserves angular distance. Express its
    // share of the attitude limit in the same units as the point bound so
    // the search admits a candidate only when both constraints hold.
    const scale: number | undefined = demand.attitude === undefined
      ? undefined
      : (180 * demand.bound) / (Math.PI * demand.attitude);
    return (
      frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    ): IAutoMovieMotionHumanGrasp.IKey => {
      const wrist: IAutoMovieMotionHumanHand.IWrist = {
        point: AutoMovieCoreVector3.subtract(
          frame.point,
          AutoMovieCoreQuaternion.rotateVector(frame.rotation, socket),
        ),
        rotation: frame.rotation,
      };
      return {
        posture: demand.posture,
        wrist,
        bend,
        goal: goal(frame, bend),
        reference: false,
        judge: (bones: IAutoMovieResolvedBones): number =>
          Math.max(
            demand.least ?? 0,
            scale === undefined ? 0 : scale * AutoMovieCoreQuaternion.angle(
              bones[hand]!.worldRotation, frame.rotation,
            ),
            strayed(
              {
                point: point(bones),
                rotation: bones[hand]!.worldRotation,
              },
              frame,
            ),
          ),
        bound: demand.bound,
      };
    };
  };
}

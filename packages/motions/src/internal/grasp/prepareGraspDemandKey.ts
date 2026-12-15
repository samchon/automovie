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
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { preparePoint as humanHandPreparePoint } from "../hand-placement/human-hand/preparePoint";
import { prepareStrikingHeldDeviation } from "../striking-held/prepareStrikingHeldDeviation";
import { prepareStrikingHeldGoal } from "../striking-held/prepareStrikingHeldGoal";
import type { IGraspDemand } from "./IGraspDemand";

/**
 * A demanded pose as a key of the grasp's choice, fitted and judged as the
 * demanding action fits and judges its pose (`prepareStrikingReachMiss`): its own
 * goal for the held tool (`prepareStrikingHeldGoal`), the elbow at the place of
 * least joint strain the fit itself finds, on its own arm solution rather
 * than the grasp's, on the demanded posture with the other limbs it shows (a
 * support hand, which the posture resolver couples with the arm); judged by
 * how far the tool strays from the frame (`prepareStrikingHeldDeviation`), never
 * below a stray the demand proved before any search, within the action's own
 * bound.
 * Parameter body: The body.
 * Parameter side: The hand of every demand's tool: a law reads its tool from
 * the grip it is given (`prepareGrip`'s `tool`), which holds that grip's
 * hand, and a use's tool is read in the use's own hand.
 * Returns: For a demanded pose, the key.
 */
export function prepareGraspDemandKey(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  demand: IGraspDemand,
) => IAutoMovieMotionHumanGrasp.IKey {
  const hand: number = AutoMovieCoreBoneIndex[`${side}Hand`];
  const socket: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
  )().point;
  const point: ReturnType<typeof humanHandPreparePoint> =
    humanHandPreparePoint(body, side, "grip");
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side);
  return (
    demand: IGraspDemand,
  ): IAutoMovieMotionHumanGrasp.IKey => {
    const wrist: IAutoMovieMotionHumanHand.IWrist = {
      point: AutoMovieCoreVector3.subtract(
        demand.frame.point,
        AutoMovieCoreQuaternion.rotateVector(demand.frame.rotation, socket),
      ),
      rotation: demand.frame.rotation,
    };

    // The hanging arm's elbow, only the fallback of a fit that finds no
    // legal swivel: the goal leaves the elbow to the body.
    const bend: IAutoMovieVector3 = hang(demand.posture);
    const strayed: ReturnType<typeof prepareStrikingHeldDeviation> =
      prepareStrikingHeldDeviation(demand.tool, demand.back);
    // A rigid hand-to-site transform preserves angular distance. Express its
    // share of the attitude limit in the same units as the point bound so
    // the search admits a candidate only when both constraints hold.
    const scale: number | undefined = demand.attitude === undefined
      ? undefined
      : (180 * demand.bound) / (Math.PI * demand.attitude);
    return {
      posture: demand.posture,
      wrist,
      bend,
      goal: prepareStrikingHeldGoal({ body }, demand.tool, demand.back)(
        demand.frame,
        bend,
      ),
      reference: false,
      judge: (bones: IAutoMovieResolvedBones): number =>
        Math.max(
          demand.least ?? 0,
          scale === undefined ? 0 : scale * AutoMovieCoreQuaternion.angle(
            bones[hand]!.worldRotation, demand.frame.rotation,
          ),
          strayed(
            {
              point: point(bones),
              rotation: bones[hand]!.worldRotation,
            },
            demand.frame,
          ),
        ),
      bound: demand.bound,
    };
  };
}

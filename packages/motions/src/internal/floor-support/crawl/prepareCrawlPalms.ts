import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetFromWrist } from "../../arm-placement/prepareHumanArmTargetFromWrist";
import {
  prepareHumanHandTargetFrame,
} from "../../hand-kinematics/prepareHumanHandTargetFrame";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * Prepare the crawl's two flat-palm frames. Each current palm is placed once
 * and paired with the closed-form anatomical crawl elbow pole (pointing back
 * toward the hips and slightly outward in the pitched trunk frame, following
 * `ozz-animation` `744eb9d99f` `IKTwoBoneJob` and `fitting.md#swivel`),
 * avoiding per-sample swivel/collider searches during preparation and playback.
 * Parameter body: The unchanged body and hand surfaces for this crawl plan.
 * Parameter forward: Fixed world heading used by both flat palms; callbacks must
 * not mutate it.
 * Parameter flat: The crawl frame owner's immutable side-only flat digit shapes.
 * Returns: A current-posture/palm-point writer preserving left-then-right order.
 */
export function prepareCrawlPalms(
  body: IAutoMovieMotionHumanBody,
  forward: IAutoMovieVector3,
  flat: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanPosture["joints"]>
  >,
): (
  posture: IAutoMovieMotionHumanPosture,
  palm: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
) => IAutoMovieMotionHumanPosture {
  const frames: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanHandTargetFrame>
  > = {
    left: prepareHumanHandTargetFrame(
      body,
      "left",
      { x: 0, y: 1, z: 0 },
      { surface: "palm", shape: "flat", forward },
    ),
    right: prepareHumanHandTargetFrame(
      body,
      "right",
      { x: 0, y: 1, z: 0 },
      { surface: "palm", shape: "flat", forward },
    ),
  };
  const contacts: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: { ...humanHandPrepareOffset(body, "left", "palm", "flat")().point },
    right: { ...humanHandPrepareOffset(body, "right", "palm", "flat")().point },
  };
  const goal = {
    left: prepareHumanArmTargetFromWrist(contacts.left),
    right: prepareHumanArmTargetFromWrist(contacts.right),
  };
  const pole: Record<
    AutoMovieHumanSide,
    ReturnType<typeof AutoMovieMotionHumanBend.prepareArm>
  > = {
    left: AutoMovieMotionHumanBend.prepareArm(body, "left", "hang"),
    right: AutoMovieMotionHumanBend.prepareArm(body, "right", "hang"),
  };
  return (
    posture: IAutoMovieMotionHumanPosture,
    palm: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ): IAutoMovieMotionHumanPosture => {
    let out: IAutoMovieMotionHumanPosture = posture;
    for (const side of ["left", "right"] as const) {
      const point: IAutoMovieVector3 = palm[side];
      const frame: ReturnType<ReturnType<typeof prepareHumanHandTargetFrame>> =
        frames[side](posture);
      const wrist: IAutoMovieMotionHumanHand.IWrist = frame.place(point);
      const bend: IAutoMovieVector3 = pole[side](posture);
      out = {
        ...out,
        joints: { ...out.joints, ...flat[side] },
        limbs: {
          ...out.limbs,
          // Closed-form anatomical pole places the elbow directly without a search.
          [`${side}Arm`]: {
            ...goal[side](wrist, bend),
            elbow: "placed",
          },
        },
      };
    }
    return out;
  };
}

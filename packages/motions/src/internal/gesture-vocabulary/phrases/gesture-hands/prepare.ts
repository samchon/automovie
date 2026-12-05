import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanGesture, IAutoMovieVector3, IAutoMovieMotionHumanGestureStroke, IAutoMovieQuaternion, IAutoMovieMotionHumanHand, AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetSidedTarget } from "../../../arm-targeting/prepareHumanArmTargetSidedTarget";
import { HumanHandShape } from "../../../hand-kinematics/presets/HumanHandShape";
import { humanHandEmblem } from "../../../hand-kinematics/humanHandEmblem";
import { prepareAimHumanHand } from "../../../hand-kinematics/prepareAimHumanHand";

import type { PrepareP } from "./PrepareP";
import type { PrepareStroke } from "./PrepareStroke";
import type { IPrepared as IGestureHandsPrepared } from "./IPrepared";
import type { IFinger as IGestureHandsFinger } from "./IFinger";
import type { PrepareFingersGoal } from "./PrepareFingersGoal";
import type { IHandRead as IGestureHandsHandRead } from "./IHandRead";

/*
 * A gesture's hands: each moving hand's request on the stroke's goal and its
 * fingers' shape at a second, and the moving arms planned over the whole
 * gesture as one trajectory (`AutoMovieMotionHumanArmPlanned`).
 */

/**
 * Prepare one gesture hand: its fixed palm turn and finger-shape tables, and
 * readers that turn a stroke goal into a hand request and fingers at each
 * posture. The request is turned in the hand's own palm plane (mirrored for
 * the left hand), its aimed digit pointed at the world's up or down, and the
 * fingers carried from the posture's own (the relaxed cascade where it holds
 * none) to the gesture's shape by the transport's share.
 * Parameter body: The body used by this gesture plan.
 * Parameter side: The moving hand.
 * Parameter p: The gesture's turn, emblem and digit aim.
 * Parameter digit: The aimed digit's direction in the hand's frame, when one is
 * aimed.
 * Parameter elbow: The Effort's elbow modifier, a share of the upper arm added to
 * the goal's outward elbow hint.
 * Parameter stroke: The stroke's hand surface and shape, which its kind fixes.
 * Returns: The hand and finger readers; an optional caller-owned joint record
 * receives the fingers and is returned.
 */
export function prepare(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  p: Pick<IAutoMovieMotionHumanGesture.IParams, PrepareP>,
  digit: IAutoMovieVector3 | undefined,
  elbow: number,
  stroke: Pick<IAutoMovieMotionHumanGestureStroke.IHand, PrepareStroke>,
): IGestureHandsPrepared {
  const turn: IAutoMovieQuaternion | undefined =
    p.turn === undefined
      ? undefined
      : AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: -1, z: 0 })(
          (side === "left" ? -1 : 1) * p.turn,
        );
  // The aimed digit's turn onto the world's up or down, when one is aimed.
  const aimed: ReturnType<typeof prepareAimHumanHand> | undefined =
    digit === undefined || p.aim === undefined
      ? undefined
      : prepareAimHumanHand(digit, p.aim.toward);
  const relaxed: ReturnType<typeof HumanHandShape> = HumanHandShape(
    side,
    "relaxed",
  );
  const emblem: ReturnType<typeof HumanHandShape> | undefined =
    p.shape === undefined ? undefined : humanHandEmblem(side, p.shape);
  // The finger table of a goal's shape: the emblem's when one is given.
  function table(shape: IAutoMovieMotionHumanHand.Shape): readonly IGestureHandsFinger[] {
    const angles: ReturnType<typeof HumanHandShape> =
      emblem ?? HumanHandShape(side, shape);
    return (Object.keys(angles) as AutoMovieHumanoidBone[]).map(
      (bone: AutoMovieHumanoidBone): IGestureHandsFinger => ({
        bone,
        at: angles[bone]!,
        relaxed: relaxed[bone]!,
        curls: !bone.includes("Thumb") && emblem === undefined,
      }),
    );
  }
  // The stroke's own shape and surface, fixed by its kind, so every goal of
  // the stroke is read with the finger table and the request reader prepared
  // here, once.
  const strokeFingers: readonly IGestureHandsFinger[] = table(stroke.shape);
  const emit: ReturnType<typeof prepareHumanArmTargetSidedTarget> =
    prepareHumanArmTargetSidedTarget(
      body,
      side,
      stroke.surface,
      stroke.shape,
    );
  const fingers: IGestureHandsPrepared["fingers"] = (
    goal: Pick<IAutoMovieMotionHumanGestureStroke.IHand, PrepareFingersGoal>,
    envelope: number,
    output?: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const entries: readonly IGestureHandsFinger[] = strokeFingers;
    const joints: IAutoMovieMotionHumanPosture["joints"] = output ?? {};
    const askedCurl: number = emblem === undefined ? (goal.curl ?? 0) : 0;

    // From the hand the posture before the gesture holds (the relaxed
    // cascade where it holds no finger), so a hand an entry laid flat on
    // a thigh leaves and comes back flat, not curled into the thigh.
    for (const entry of entries) {
      const curl: number = entry.curls ? askedCurl : 0;
      const own: readonly [number, number, number] | undefined =
        joints[entry.bone];
      const flexion: number = own?.[0] ?? entry.relaxed[0];
      const spread: number = own?.[1] ?? 0;
      // The digit's own roll too (a thumb the entry turned), carried to the
      // shape's none: dropped, it would snap at the gesture's first frame.
      const twist: number = own?.[2] ?? 0;
      joints[entry.bone] = [
        flexion + (entry.at[0] + curl - flexion) * envelope,
        spread + (entry.at[1] - spread) * envelope,
        twist * (1 - envelope),
      ];
    }
    return joints;
  };
  return {
    fingers,
    hand: (
      posture: IAutoMovieMotionHumanPosture,
      goal: IAutoMovieMotionHumanGestureStroke.IHand,
      envelope: number,
      output?: IAutoMovieMotionHumanPosture["joints"],
    ): IGestureHandsHandRead => {
      const turned: IAutoMovieQuaternion =
        turn === undefined
          ? goal.rotation
          : AutoMovieEngineQuaternion.multiply(goal.rotation, turn);
      const point: IAutoMovieVector3 = goal.point;
      const rotation: IAutoMovieQuaternion =
        aimed === undefined ? turned : aimed(turned);
      const bend: IAutoMovieVector3 =
        goal.elbow === undefined
          ? AutoMovieMotionHumanBend.prepareHang(
              body,
              side,
              goal.out + elbow,
            )(posture)
          : AutoMovieMotionHumanBend.prepareArm(
              body,
              side,
              goal.elbow,
              goal.out + elbow,
            )(posture);
      return {
        request: emit({ point, rotation, bend }),
        fingers: fingers(goal, envelope, output),
      };
    },
  };
}

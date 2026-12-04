import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import type { IHumanRegripStill } from "./IHumanRegripStill";

/*
 * The in-hand solver behind `AutoMovieMotionHumanCustody.regrip`: a held prop
 * twisted with the hand about one of its own axes, shifted in a still hand to
 * the grip another of its sites takes, or rolled across the fingers.
 *
 * Every motion is a pure function of its progress in [0, 1], minimum-jerk
 * (Flash and Hogan 1985): a twist turns the hand and the prop rigidly about the
 * axis line by the angle times the progress; a shift or a roll moves the prop
 * in the hand's frame from where the grip stored it to its end, its origin on a
 * straight line and its rotation along the shortest arc, as the grip window's
 * in-hand displacement (`IAutoMovieMotionHumanContactWindow.inHand`).
 */
/*
 * The hand's frame and the arm goal that keeps it still, read at the
 * action's entry.
 */
export function humanRegripStill(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IHumanRegripStill {
  const bone: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  const placed: IAutoMovieResolvedBone = preparePoseBones(context.body, [bone])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[bone]]!;
  const hand: IAutoMovieRigidTransform = {
    position: placed.worldPosition,
    rotation: placed.worldRotation,
  };
  const { leftArm, rightArm }: IAutoMovieMotionHumanPosture["limbs"] =
    context.entry.posture.limbs;
  const goal: IAutoMovieHumanLimbGoal = {
    ...((side === "left" ? leftArm : rightArm) ?? {
      bend: AutoMovieEngineVector3.add(hand.position, { x: 0, y: -1, z: 0 }),
    }),
    point: hand.position,
    rotation: hand.rotation,
  };
  return { hand, goal };
}

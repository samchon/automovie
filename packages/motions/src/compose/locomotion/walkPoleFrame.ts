import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { motionHumanHeld } from "../internal/motionHumanHeld";
import { prepareResolveHumanTrunk } from "../../internal/trunk-pose/prepareResolveHumanTrunk";
import type { IWalkPoleFrameArm as IArm } from "../../internal/locomotion/IWalkPoleFrameArm";
import type { IWalkPoleFrameHand } from "../../internal/pole-vault/IWalkPoleFrameHand";
import type { IWalkPoleFramePole } from "../../internal/pole-vault/IWalkPoleFramePole";
import { walkPoleFrameArm as arm } from "../../internal/locomotion/walkPoleFrameArm";

/*
 * The prop the entry holds in one hand or both, with an end.
 * Parameter context: The action's context.
 * Parameter prop: The prop's subject id.
 * Parameter end: The end's affordance id.
 * Returns: The pole; undefined when no hand holds it or it declares no such
 * end.
 */
export function walkPoleFrame(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "entry" | "prop">,
  prop: string,
  end: string,
): IWalkPoleFramePole | undefined {
  const hands: IWalkPoleFrameHand[] = [];
  let at: IAutoMovieVector3 | undefined;
  for (const side of ["right", "left"] as const) {
    if (context.entry.holds[side] !== prop) continue;
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      side,
      prop,
    );
    const found: IAutoMovieAffordance | undefined = held.affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === end,
    );
    if (found === undefined) return undefined;
    at = found.frame.translation;
    // The grip socket in the hand, holding the prop as it entered.
    const { hand: wrist, lower, hung: straight }: IArm = arm(side);
    const entered: IAutoMovieResolvedBones = preparePoseBones(
      context.body,
      HumanHand.frameBones(context.body, side, "grip"),
    )(context.entry.pose);
    const bone: IAutoMovieResolvedBone =
      entered[AutoMovieEngineBoneIndex[wrist]]!;
    // The forearm's way in the hand at the wrist's neutral: the arm at
    // clinical zero.
    const hung: IAutoMovieResolvedBones = prepareResolveHumanTrunk(
      context.body,
      [lower, wrist],
    )(context.entry.posture, { ...context.entry.posture.joints, ...straight });
    const hand: IAutoMovieResolvedBone =
      hung[AutoMovieEngineBoneIndex[wrist]]!;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      held.frame.rotation,
    );
    hands.push({
      side,
      held: held.frame,
      socket: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(bone.worldRotation),
        AutoMovieEngineVector3.subtract(
          HumanHand.prepareFrame(context.body, side, "grip")(entered).point,
          bone.worldPosition,
        ),
      ),
      proximal: AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(hand.worldRotation),
          AutoMovieEngineVector3.subtract(
            hung[AutoMovieEngineBoneIndex[lower]]!.worldPosition,
            hand.worldPosition,
          ),
        ),
      ),
      grip: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.scale(held.frame.position, -1),
      ),
    });
  }
  if (hands.length === 0 || at === undefined) return undefined;
  const tip: IAutoMovieVector3 = at;
  hands.sort(
    (a: IWalkPoleFrameHand, b: IWalkPoleFrameHand): number =>
      AutoMovieEngineVector3.distance(b.grip, tip) -
      AutoMovieEngineVector3.distance(a.grip, tip),
  );
  const carrying: IWalkPoleFrameHand = hands[0]!;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(tip, carrying.grip),
  );
  return {
    prop,
    hands,
    end: tip,
    axis,
    length: AutoMovieEngineVector3.distance(tip, carrying.grip),
    fulcrum:
      hands.length > 1
        ? AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(hands[1]!.grip, carrying.grip),
            axis,
          )
        : 0,
  };
}

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmTargetGoal } from "../../compose/internal/humanArmTargetGoal";
import { chooseHumanTouchStance } from "../../compose/internal/chooseHumanTouchStance";
import { prepareHumanTouchStanceReaches } from "../../compose/internal/humanTouchStanceReaches";
import { pickUpAdjustStepped } from "../../handling/internal/pickUpAdjustStepped";
import type { pickUpPosture } from "../../handling/internal/pickUpPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { placeOverHeadPath } from "./placeOverHeadPath";
import type { IHumanTrunkPoseWrist } from "../../compose/internal/IHumanTrunkPoseWrist";
import { prepareHumanTrunkPoseLeast } from "../../compose/internal/humanTrunkPoseLeast";

/*
 * A neck-loop dresser's stance (`placeOverHead`): the first of standing where
 * it entered and one adjustment step toward the hands' place at the crown from
 * which both hands clear the crown, each shoulder within its arm of the hand's
 * place at the path's apex or brought within it by the hip hinge, as
 * Vahrenkamp, Asfour and Dillmann 2013's Algorithm 1 tries base poses
 * (`chooseHumanTouchStance`). Read from the plan's context,
 * arms, entry, reach and path.
 *
 * A refusal here is the geometry's, not the step's: the small woman (`f-small`,
 * reach 0.462 m) setting a ribbon from in front over the seated average man's
 * head, her feet 0.3 m before his seat's front edge, has the hand's place at
 * the apex 0.85 m ahead of and 0.32 m above her shoulder, 0.67 m ahead after
 * the step; standing at his knees and hinged at the hip at any angle (a 0.45 m
 * trunk), her shoulder comes no nearer it than 0.56 m, past her reach, so no
 * step limit could admit the layout and the refusal names the reach.
 * Parameter scope: What the plan chooses the stance from.
 * Returns: The chosen stance and the context as a stance.
 * When no stance clears the crown.
 */
export function placeOverHeadStance(
  scope: placeOverHeadStance.IScope,
): placeOverHeadStance.IChosen {
  const {
    context,
    p,
    body,
    side,
    other,
    entry,
    pose,
    shoulders,
    reach,
    path,
    holding,
    grasping,
  }: placeOverHeadStance.IScope = scope;
  const near: IHand = prepareHand(body, side, holding(path.apex));
  const hands: readonly IHand[] = [
    near,
    prepareHand(body, other, grasping(path.apex)),
  ];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const shoulderBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    shoulders,
  );

  // A stance from which both hands clear the crown: each shoulder within
  // its arm of the hand's place at the path's apex, or brought within it
  // by the hip hinge the descent takes (`HumanTrunkPose`). A crown no
  // hinge brings within the arm is refused, naming the partner.
  function crowned(
    stance: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    const placed: IAutoMovieResolvedBones =
      stance === entry
        ? pose
        : shoulderBones(resolve(stance).pose);
    const from: IAutoMovieMotionHumanActionContext<object> = on(stance);
    for (const { shoulder, point, wrist } of hands) {
      const miss: number =
        AutoMovieEngineVector3.distance(
          placed[shoulder]!.worldPosition,
          point,
        ) - reach;
      if (miss <= 0) continue;
      const least: ReturnType<typeof prepareHumanTrunkPoseLeast> =
        prepareHumanTrunkPoseLeast(from, [wrist.side]);
      if (
        !prepareHumanTouchStanceReaches(
          (asked: IHumanTrunkPoseWrist): number => least([asked]),
        )(wrist)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "partner",
          value: p.partner,
          feasible: {
            kind: "range",
            minimum: null,
            maximum: reach,
            unit: "m",
          },
          reason: `the ${wrist.side} hand would pass ${(miss * 1000).toFixed(0)} mm beyond the arm's reach to clear the partner's crown`,
          fix: "have the partner bow, kneel or sit first, or stand nearer",
        });
    }
    return stance;
  }

  // The context as the stance a candidate stands in: the hip hinge is
  // solved on it.
  function on(
    stance: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanActionContext<object> {
    return stance === entry
      ? context
      : { ...context, entry: { ...context.entry, posture: stance } };
  }

  // The dresser's stance is chosen as Vahrenkamp et al. 2013's Algorithm 1
  // tries base poses (`chooseHumanTouchStance`)
  // between the law's two candidates in this order: standing where it
  // entered, then one adjustment step toward the hand's place at the
  // path's apex (`pickUpAdjust.stepped`: Tomita et al. 2024's step
  // timing, a step bounded by `pickUpAdjust.STEP`), as a dresser steps in
  // to a seated partner's knees. The step is taken only where its stance
  // clears the crown.
  const standing: pickUpPosture.IStance = {
    posture: entry,
    at: (): IAutoMovieMotionHumanPosture => entry,
    lower: (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => posture,
  };
  const reaches: ReturnType<typeof prepareHumanTouchStanceReaches> =
    prepareHumanTouchStanceReaches(crowned);
  const stance: IStance = chooseHumanTouchStance<Stance, IStance>({
    candidates: ["standing", "stepped"],
    reach: (candidate: Stance): IStance => {
      if (candidate === "standing") {
        crowned(entry);
        return { posture: entry, stride: null };
      }
      const stride: pickUpPosture.IStance | null = pickUpAdjustStepped(
        context,
        side,
        near.wrist.point,
        standing,
        undefined,
        reach,
        (posture: IAutoMovieMotionHumanPosture): boolean =>
          reaches(posture),
      );
      if (stride === null || stride.step === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "partner",
          value: p.partner,
          reason:
            "no adjustment step brings both hands within their arms above the partner's crown",
          fix: "have the partner bow, kneel or sit first, or stand nearer",
        });
      return { posture: stride.posture, stride };
    },
  });

  return { on, stance };
}

/*
 * A hand at the path's apex: its shoulder's bone, its target's point and the
 * wrist that lays it there.
 */
interface IHand {
  shoulder: number;
  point: IAutoMovieVector3;
  wrist: IHumanTrunkPoseWrist;
}

/*
 * Prepare a hand's place at the path's apex.
 */
function prepareHand(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionHumanArmTarget.ITarget,
): IHand {
  return {
    shoulder:
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm,
    point: target.point,
    wrist: {
      side,
      point: prepareHumanArmTargetGoal(body, side)(target).point,
      rotation: target.rotation,
    },
  };
}

/*
 * What a neck-loop dresser's stance reads and what it is.
 */
export namespace placeOverHeadStance {
  /*
   * What a neck-loop plan chooses its stance from.
   */
  export interface IScope {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlaceOverHead>;

    /*
     * The action's parameters.
     */
    p: IAutoMovieMotionHumanPlaceOverHead;

    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The hand that holds the loop at entry.
     */
    side: AutoMovieHumanSide;

    /*
     * The hand that takes the loop's other handle.
     */
    other: AutoMovieHumanSide;

    /*
     * The entry posture.
     */
    entry: IAutoMovieMotionHumanPosture;

    /*
     * The entry pose's bones.
     */
    pose: IAutoMovieResolvedBones;

    /*
     * The shoulder joints a stance is read at.
     */
    shoulders: readonly AutoMovieHumanoidBone[];

    /*
     * The arm's reach, metres.
     */
    reach: number;

    /*
     * The loop's path.
     */
    path: placeOverHeadPath.IPath;

    /*
     * The holding hand's target for a loop frame.
     * Parameter frame: The loop's frame.
     * Returns: The target.
     */
    holding: (
      frame: IAutoMovieRigidTransform,
    ) => IAutoMovieMotionHumanArmTarget.ITarget;

    /*
     * The other hand's target for a loop frame.
     * Parameter frame: The loop's frame.
     * Returns: The target.
     */
    grasping: (
      frame: IAutoMovieRigidTransform,
    ) => IAutoMovieMotionHumanArmTarget.ITarget;
  }

  /*
   * The chosen stance and the context as a stance.
   */
  export interface IChosen {
    /*
     * The context as the stance a candidate stands in.
     * Parameter stance: The stance.
     * Returns: The context on it.
     */
    on: (
      stance: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieMotionHumanActionContext<object>;

    /*
     * The dresser's chosen stance.
     */
    stance: IStance;
  }
  /*
   * The dresser's chosen stance.
   */
  export interface IStance {
    /*
     * The posture the dresser stands in at the crown.
     */
    posture: IAutoMovieMotionHumanPosture;

    /*
     * The adjustment step that brings it there; null standing where it entered.
     */
    stride: pickUpPosture.IStance | null;
  }
}


/*
 * The dresser's chosen stance (`placeOverHeadStance.IStance`).
 */
type IStance = placeOverHeadStance.IStance;
/*
 * The stances a dresser is placed in, in the law's order.
 */
type Stance = "standing" | "stepped";

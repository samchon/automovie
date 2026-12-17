import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBodyFitExterior } from "../../body-fit/exterior/IHumanBodyFitExterior";
import type { IHumanFitPairsPair } from "../../body-fit/pairs/IHumanFitPairsPair";
import { prepareHumanFitProbe } from "../../body-fit/pairs/prepareHumanFitProbe";
import { prepareHumanBodyFitFit } from "../../body-fit/prepareHumanBodyFitFit";
import { prepareHumanColliderSegmentMinimum } from "../../collider-placement/bounds/prepareHumanColliderSegmentMinimum";
import { prepareHumanHandAlignment } from "../../hand-kinematics/prepareHumanHandAlignment";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { preparePlaceHumanHandSurface } from "../../hand-placement/preparePlaceHumanHandSurface";
import { prepareHumanLegGoalAt } from "../../leg-placement/prepareHumanLegGoalAt";
import { prepareMixHumanPosture } from "../../rider-placement/equestrian/prepareMixHumanPosture";
import type { IHumanFramePrepared } from "../../stair-contact/IHumanFramePrepared";
import type { IExtent } from "../../terrain/crossing-surface/IExtent";
import { SWING_RISE } from "../../terrain/plan-named-vault-data/SWING_RISE";
import { humanJointTriple } from "../humanJointTriple";
import { humanPostureHeading } from "../humanPostureHeading";
import { prepareDisplayHumanPosture } from "../prepareDisplayHumanPosture";
import type { IVaultFit } from "./IVaultFit";
import type { IVaultSolution } from "./IVaultSolution";
import type { VaultPhase } from "./VaultPhase";
import { prepareVaultClearance } from "./prepareVaultClearance";
import { prepareVaultTargets } from "./prepareVaultTargets";
import { vaultMiss } from "./vaultMiss";

/**
 * Fit both feet and the bearing hand together against the obstacle. The hips
 * start over the two soles. Lean toward the palm until the bearing shoulder
 * lies level with the hips, sharing that bend down the spine before rolling
 * the pelvis. The limb solves only seed the joint fit. Replacing any limb
 * after that fit would lose the clearance of the other segments.
 *
 * @see https://londonparkour.com/tutorials/how-to-step-vault-hand-first/
 * @see https://github.com/tesseract-robotics/trajopt/tree/8da5bb00b690647318a12fa4f5dd7e6c8a0f501c
 */
export function prepareVaultFit(
  body: IAutoMovieMotionHumanBody,
  frame: IHumanFramePrepared,
  deck: IExtent,
  entry: IAutoMovieMotionHumanPosture,
  exit: IAutoMovieMotionHumanPosture,
  hand: AutoMovieHumanSide,
  palm: IAutoMovieVector3,
  exterior: IHumanBodyFitExterior,
): IVaultFit {
  const display: ReturnType<typeof prepareDisplayHumanPosture> = prepareDisplayHumanPosture(
    body,
  );
  const initial: ReturnType<typeof prepareHumanBodyFitFit> = prepareHumanBodyFitFit(
    { body },
    exterior,
  );
  const measure: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const yaw: number = entry.yaw;
  const local: IAutoMovieRigidTransform = {
    position: frame.point({ x: 0, y: 0, z: 0 }),
    rotation: humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
  };
  const bone: "leftHand" | "rightHand" = `${hand}Hand`;
  const socket: IAutoMovieMotionHumanHand.IFrame = prepareOffset(body, hand, "palm", "flat")();
  const rotation: IAutoMovieQuaternion = prepareHumanHandAlignment(socket)({
    normal: { x: 0, y: -1, z: 0 },
    forward: frame.direction({ x: 0, y: 0, z: 1 }),
  });
  const wrist: IAutoMovieMotionHumanHand.IWrist = preparePlaceHumanHandSurface(socket.point)(
    palm,
    rotation,
  );
  // A palm socket may lie inside the collision profile. Keep its horizontal
  // location and place the actual lower surface on the deck.
  let lowest: number | undefined;
  for (const segment of body.colliders.segments)
    if (segment.bone === bone && segment.shapes.length > 0) {
      const bottom: number = prepareHumanColliderSegmentMinimum(segment)({
        bone,
        localRotation: rotation,
        worldRotation: rotation,
        worldPosition: wrist.point,
      });
      lowest = lowest === undefined ? bottom : Math.min(lowest, bottom);
    }
  const shift: number = lowest === undefined ? 0 : palm.y - lowest;
  const station: IAutoMovieVector3 = { ...palm, y: palm.y + shift };
  const support: IAutoMovieMotionHumanBodyFitTypes.ITarget = {
    bone,
    rotation,
    goal: { ...wrist.point, y: wrist.point.y + shift },
  };
  const sign: number = hand === "left" ? 1 : -1;
  const arm: IAutoMovieHumanLimbGoal = {
    ...wrist,
    contact: socket.point,
    planted: true,
    bend: frame.point({
      x: frame.local(palm).x + sign * measure.forearm,
      y: deck.height + measure.forearm,
      z: deck.near,
    }),
  };
  const lean: number = -sign * Math.atan2(
    measure.shoulderHeight - measure.hipHeight, measure.shoulderHalfWidth,
  ) * 180 / Math.PI;
  const spine: number = body.projection.values("spine", 0, lean, 0).abduction ??
    0;
  const chest: number = body.projection.values("chest", 0, lean - spine, 0).abduction ??
    0;
  const roll: number = lean - spine - chest;
  const origin: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    humanPostureHeading({ yaw, pitch: 0, roll }),
    body.rest[AutoMovieCoreBoneIndex.hips]!,
  );
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...entry.joints,
    ...HumanHandShape(hand, "flat"),
    spine: [0, spine, 0],
    chest: [0, chest, 0],
    // Counter the side bend through the two cervical joints to keep the
    // landing in sight while the palm bears the trunk.
    neck: [0, body.projection.values("neck", 0, -lean / 2, 0).abduction ?? 0, 0],
    head: [0, body.projection.values("head", 0, -lean / 2, 0).abduction ?? 0, 0],
  };
  const leftLeg: ReturnType<typeof leg> = leg("left", exit.limbs.leftLeg!);
  const rightLeg: ReturnType<typeof leg> = leg("right", exit.limbs.rightLeg!);
  const lift: number = deck.height + SWING_RISE * measure.footLength;
  const targets: ReturnType<typeof prepareVaultTargets> =
    prepareVaultTargets(body, frame, local, deck, hand, support, lift);
  const clearance: ReturnType<typeof prepareVaultClearance> =
    prepareVaultClearance(body, exterior);
  let repair: typeof initial | undefined;
  return { station, lift, clearance, articulate, solve };

  // At a folded key the thigh surfaces can cross above the joint-to-joint
  // capsules. Re-centre the same objective on the displayed collision.
  function fit(
    input: Parameters<typeof initial>[0],
  ): ReturnType<typeof initial> {
    const result: ReturnType<typeof initial> = initial(input);
    if (clearance.intersection(display(result.posture)) === undefined)
      return result;
    repair ??= prepareHumanBodyFitFit({
      body,
      pairs: clearance.pairs.map((
        pair: IHumanFitPairsPair,
      ): IHumanFitPairsPair =>
        pair.a.bone.endsWith("UpperLeg") && pair.b.bone.endsWith("UpperLeg")
          ? { ...pair, probe: prepareHumanFitProbe(body, pair) }
          : pair,
      ),
    }, exterior);
    return repair({ ...input, start: result.posture });
  }

  function leg(side: AutoMovieHumanSide, standing: IAutoMovieHumanLimbGoal):
    (hips: IAutoMovieVector3, toe: IAutoMovieVector3) => IAutoMovieHumanLimbGoal {
    const reach: ReturnType<typeof prepareHumanLegGoalAt> = prepareHumanLegGoalAt(
      body,
      side,
    );
    const offset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      standing.rotation!,
      standing.contact!,
    );
    return (
      hips: IAutoMovieVector3,
      toe: IAutoMovieVector3,
    ): IAutoMovieHumanLimbGoal =>
      reach(
        { root: hips, yaw },
        AutoMovieCoreVector3.subtract(toe, offset),
        standing.rotation!,
        true,
      );
  }

  function articulate(
    posture: IAutoMovieMotionHumanPosture,
    pose: IAutoMoviePose = display(posture),
  ): IAutoMovieMotionHumanPosture {
    return {
      ...posture, limbs: {},
      joints: Object.fromEntries(pose.joints.map(
        (
          joint: IAutoMovieJointPose,
        ): [string, ReturnType<typeof humanJointTriple>] =>
          [joint.bone, humanJointTriple(joint)],
      )),
    };
  }

  function solve(
    feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    phase: VaultPhase,
    moving: AutoMovieHumanSide,
    prior: IAutoMovieMotionHumanPosture,
    transferFrom?: IAutoMovieMotionHumanPosture,
  ): IVaultSolution {
    const hips: IAutoMovieVector3 = frame.point({
      x: (deck.left + deck.right) / 2,
      y: measure.hipHeight,
      z: (frame.local(feet.left).z + frame.local(feet.right).z - measure.footLength) / 2,
    });
    const posture: IAutoMovieMotionHumanPosture = articulate({
      root: AutoMovieCoreVector3.subtract(hips, origin),
      yaw,
      pitch: 0,
      roll,
      joints,
      limbs: {
        leftLeg: leftLeg(hips, feet.left),
        rightLeg: rightLeg(hips, feet.right),
        [`${hand}Arm`]: arm,
      },
    });
    const goals: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = targets(
      feet,
      phase,
      moving,
    );
    const first: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
      posture,
      targets: goals,
    });
    // The first trust region can end short of the step. Re-centre it on
    // the fitted pose, keeping the same preferred pose and every goal.
    let stance: IAutoMovieMotionHumanBodyFitTypes.IResult = vaultMiss(first) === undefined
      ? first
      : fit({ posture, start: first.posture, targets: goals });
    // Both can stay in the canonical start's basin. Continue from the key
    // before, which already met nearly the same goals, and keep that fit
    // only when it meets every goal.
    if (vaultMiss(stance) !== undefined) {
      const continued: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
        posture,
        start: prior,
        targets: goals,
      });
      if (vaultMiss(continued) === undefined) stance = continued;
    }
    if (transferFrom === undefined) return { stance };
    return {
      stance,
      transfer: fit({
        posture: prepareMixHumanPosture(transferFrom, stance.posture)(0.5),
        targets: [goals[moving === "left" ? 1 : 0]!, support],
      }),
    };
  }
}

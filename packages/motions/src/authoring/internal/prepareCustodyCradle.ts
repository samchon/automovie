import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCustodyGrip } from "../../internal/prop-custody/humanCustodyGrip";
import { humanHeldHold } from "../../internal/held-prop/humanHeldHold";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import {
  prepareAlignHumanHandSurface,
} from "../../internal/hand-kinematics/prepareAlignHumanHandSurface";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { holdInfantBasis } from "../../internal/tasks/holdInfantBasis";
import { prepareHoldInfantCrook } from "../../tasks/internal/prepareHoldInfantCrook";

/**
 * Lay the same cradling forearm as holdInfant under the model's nape.
 *
 * Keep the attachment in the displayed grip frame (three.js Object3D.attach,
 * src/core/Object3D.js at 55ac1a2b1c21705e768cac2d0542f48d7e69bd32).
 * Rock both wrist goals and their poles as one frame about the lead shoulder.
 */
export function prepareCustodyCradle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ICradle<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const side: AutoMovieHumanSide = props.crook;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    props.prop,
  );
  const nape: IAutoMovieVector3 | undefined = held.affordances.find(
    (site) => site.id === "nape" || site.id === "crook",
  )?.frame.translation;
  if (nape === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "the carried body declares no crook or nape site",
      fix: "give the body a nape contact site",
    });

  const time: number = props.phases.time(props.time);
  const end: number = props.phases.end;
  const sway: IAutoMovieMotionHumanCustody.ISway | undefined = props.sway;
  if (sway !== undefined) {
    AutoMovieMotionHumanRefusal.Bound.within(
      "sway.period",
      sway.period,
      Number.MIN_VALUE,
      Infinity,
    );
  }
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
    `${other}LowerArm`,
    `${other}Hand`,
  ])(entry.pose);
  const shoulder: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(UP)(
    entry.posture.yaw,
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    yaw,
    FORWARD,
  );
  const toward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    yaw,
    { x: side === "left" ? 1 : -1, y: 0, z: 0 },
  );
  const { elbow, wrist } = prepareHoldInfantCrook(body, side, "cradle")(
    shoulder,
    forward,
    toward,
  );
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(elbow, wrist),
  );
  const rotation: IAutoMovieQuaternion = holdInfantBasis(
    line,
    AutoMovieEngineVector3.add(UP, AutoMovieEngineVector3.scale(forward, -0.25)),
  );
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    elbow,
    AutoMovieEngineQuaternion.rotateVector(rotation, nape),
  );
  const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    rotation,
    AutoMovieEngineQuaternion.inverse(held.frame.rotation),
  );
  const grip: IAutoMovieMotionHumanHand.IFrame =
    HumanHand.prepareOffset(body, side, "grip")();
  const original: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    wrist,
    AutoMovieEngineQuaternion.rotateVector(
      hand,
      AutoMovieEngineVector3.add(grip.point, held.frame.position),
    ),
  );
  const reposition: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(hand),
    AutoMovieEngineVector3.subtract(origin, original),
  );
  const back: IAutoMovieVector3 = held.affordances.find(
    (site) => site.id === "back",
  )?.frame.translation ?? AutoMovieEngineVector3.scale(nape, 0.55);
  const front: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    origin,
    AutoMovieEngineQuaternion.rotateVector(rotation, { ...back, z: -back.z }),
  );
  const palm: IAutoMovieMotionHumanHand.IFrame =
    HumanHand.prepareOffset(body, other, "palm")();
  const support: IAutoMovieQuaternion = prepareAlignHumanHandSurface(palm)({
    normal: AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 0,
      y: 0,
      z: -1,
    }),
    forward: line,
  });
  const supportWrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    front,
    AutoMovieEngineQuaternion.rotateVector(support, palm.point),
  );
  const leadGoal: IGoal = {
    point: wrist,
    rotation: hand,
    bend: elbow,
    contact: grip.point,
  };
  const supportGoal: IGoal = {
    point: supportWrist,
    rotation: support,
    bend: AutoMovieEngineVector3.add(supportWrist, { x: 0, y: -0.2, z: 0 }),
    contact: palm.point,
  };
  const leadIn = prepareApproach(bones, side, leadGoal);
  const supportIn = prepareApproach(bones, other, supportGoal);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const shoulderToElbow: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    elbow,
    shoulder,
  );
  const radius: number = Math.hypot(shoulderToElbow.x, shoulderToElbow.z);
  const angle: number = sway === undefined ? 0 :
    Math.asin(AutoMovieMotionHumanRefusal.Bound.within(
      "sway.amplitude", sway.amplitude, Number.MIN_VALUE, radius, "m",
    ) / radius) * 180 / Math.PI;
  const rate: number = sway === undefined ? 0 : 2 * Math.PI / sway.period;
  const approach: (t: number) => number = time === 0
    ? (): number => 1
    : (t: number): number => share(t / time);
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  const swayLead = prepareSway(shoulder, leadGoal);
  const swaySupport = prepareSway(shoulder, supportGoal);

  return prepareHumanPlan(
    {
      end,
      events: [{ name: "held", time }],
      hands: [side, other],
      posture(t: number): IAutoMovieMotionHumanPosture {
        const rocking: IAutoMovieQuaternion = turn(
          angle * Math.sin(rate * Math.max(0, t - time)),
        );
        const u: number = approach(t);
        return {
          ...entry.posture,
          limbs: {
            ...entry.posture.limbs,
            [`${side}Arm`]: t < time ? leadIn(u) : swayLead(rocking),
            [`${other}Arm`]: t < time ? supportIn(u) : swaySupport(rocking),
          },
        };
      },
      contacts: [
        {
          ...humanCustodyGrip(side, props.prop, 0, 1),
          inHand(ratio: number): IAutoMovieRigidTransform {
            const u: number = approach(ratio * end);
            return {
              position: AutoMovieEngineVector3.scale(reposition, u),
              rotation: IDENTITY,
            };
          },
        },
        { ...humanCustodyGrip(other, props.prop, time / end, 1), kind: "bear" },
      ],
      holds: [humanHeldHold(context, held)],
    },
    {
      name: `cradle:${props.prop}`,
      start: 0,
      end,
      channels: ["leftArm", "rightArm"],
    },
  );
}

type IGoal = Required<Pick<IAutoMovieHumanLimbGoal, "point" | "bend" | "rotation" | "contact">>;

/** Prepare the wrist and elbow's minimum-jerk approach from their entry pose. */
function prepareApproach(
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
  goal: IGoal,
): (u: number) => IGoal {
  const wrist = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const elbow = bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!;
  const point = AutoMovieEngineVector3.prepareLerp(
    wrist.worldPosition,
    goal.point,
  );
  const bend = AutoMovieEngineVector3.prepareLerp(
    elbow.worldPosition,
    goal.bend,
  );
  const rotation = AutoMovieEngineQuaternion.prepareSlerp(
    wrist.worldRotation,
    goal.rotation,
  );
  return (u: number): IGoal => ({
    point: point(u),
    bend: bend(u),
    rotation: rotation(u),
    contact: goal.contact,
  });
}

/** Precompute each fixed point in the shoulder's rocking frame. */
function prepareSway(
  shoulder: IAutoMovieVector3,
  goal: IGoal,
): (rotation: IAutoMovieQuaternion) => IGoal {
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.point,
    shoulder,
  );
  const bend: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.bend,
    shoulder,
  );
  return (rotation: IAutoMovieQuaternion): IGoal => {
    const at = AutoMovieEngineRigidTransform.preparePoint({
      position: shoulder,
      rotation,
    });
    return {
      point: at(point),
      bend: at(bend),
      rotation: AutoMovieEngineQuaternion.multiply(rotation, goal.rotation),
      contact: goal.contact,
    };
  };
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const IDENTITY: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();

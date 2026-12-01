import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanSignature } from "../../audit/AutoMovieMotionHumanSignature";
import { prepareHumanArmTargetFromWrist } from "../internal/humanArmTargetFromWrist";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanArmAnglesAngles } from "../internal/AutoMovieMotionHumanArmAngles";
import { prepareClimbStairsRailLine } from "./climbStairsRailLine";
import type { HumanArmJointTrajectoryReader } from "../internal/HumanArmJointTrajectoryReader";
import type { IHumanArmJointTrajectoryCarrier } from "../internal/IHumanArmJointTrajectoryCarrier";
import type { IHumanArmJointTrajectoryInput } from "../internal/IHumanArmJointTrajectoryInput";
import { prepareHumanArmJointTrajectoryCarrier } from "../internal/humanArmJointTrajectoryCarrier";
import { prepareHumanHandTargetFrame } from "../../posture/internal/HumanHandTarget";
import type { IClimbStairsRailLineLine } from "./climbStairsRailLine";
import type { IAutoMovieMotionHumanArmAngles } from "@automovie/interface";

/*
 * Carry a stance hand along a fixed rail on the stair's existing clock. The
 * hand closes on the named finite bar, slides along its axis while bearing and
 * releases before the final landing stance.
 * Parameter context: The actor and its props.
 * Parameter stairs: The unchanged tread and pelvis plan.
 * Parameter rail: The rail affordance and hand that takes it.
 * Parameter subject: The stair prop the flight belongs to, if named.
 * Returns: The stair plan with a posed, verified rail support window.
 * If the rail is absent, moves or cannot be reached
 * during the braced part of the flight.
 */
export function prepareClimbStairsRail(
  context: IAutoMovieMotionHumanActionContext,
  stairs: IAutoMovieMotionHumanActionPlan,
  rail: IAutoMovieMotionHumanClimbStairs.IRail,
  subject: string | undefined,
): IAutoMovieMotionHumanActionPlan {
  function refuse(reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "rail.point",
      value: rail.point,
      reason,
      fix: "name a reachable fixed stair rail and stage the performer beside it",
    });
  }
  if (subject === undefined)
    return refuse("a handrail needs the flight's prop subject");
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const bar: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean =>
      affordance.id === rail.point && affordance.kind === "bar",
  );
  if (
    reader.prop.fixed !== true ||
    reader.prop.motion !== undefined ||
    reader.prop.hasArticulations === true ||
    bar?.length === undefined ||
    bar.length <= 0
  )
    return refuse(subject + " has no stationary bar " + rail.point);
  const model: IAutoMovieRigidTransform = reader.frame(context.start);
  const line: IClimbStairsRailLineLine | null = prepareClimbStairsRailLine(
    model,
    { frame: bar.frame, aperture: bar.aperture, length: bar.length },
  );
  if (line === null)
    return refuse("the selected bar does not run along the flight");
  const along: IAutoMovieVector3 = line.along;
  const normal: IAutoMovieVector3 = line.normal;
  const toPoint: (root: IAutoMovieVector3) => IAutoMovieVector3 = line.point;
  const side: AutoMovieHumanSide = rail.hand;
  const left: boolean = side === "left";
  const arm: AutoMovieHumanLimb = left ? "leftArm" : "rightArm";
  const hand: "leftHand" | "rightHand" = left ? "leftHand" : "rightHand";
  const body: IAutoMovieMotionHumanBody = context.body;
  const place: ReturnType<typeof prepareHumanHandTargetFrame> =
    prepareHumanHandTargetFrame(body, side, normal, {
      surface: "grip",
      shape: "relaxed",
      forward: left ? AutoMovieEngineVector3.scale(along, -1) : along,
    });
  const target: ReturnType<typeof prepareHumanArmTargetFromWrist> =
    prepareHumanArmTargetFromWrist(
      HumanHand.prepareOffset(body, side, "grip")().point,
    );
  const bend: ReturnType<typeof AutoMovieMotionHumanBend.prepareArm> =
    AutoMovieMotionHumanBend.prepareArm(body, side, "hang");
  const angles: IAutoMovieMotionHumanArmAngles.IAngles =
    prepareHumanArmAnglesAngles(side)(context.entry.pose);
  const entry: IHumanArmJointTrajectoryInput["held"] = left
    ? { left: angles }
    : { right: angles };
  const sides: readonly AutoMovieHumanSide[] = [side];

  const duration: number = stairs.duration;
  const transit: number = Math.min(TRANSIT, duration * TRANSIT_SHARE);
  const release: number = duration - transit;
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  // The arm on the rail at a second the stairs' posture is given at.
  function gripped(
    t: number,
    bodyPose: IAutoMovieMotionHumanPosture,
  ): IHumanArmJointTrajectoryInput {
    const goal: IAutoMovieHumanLimbGoal = target(
      place(bodyPose).place(toPoint(bodyPose.root)),
      bend(bodyPose),
    );
    const weight: number = Math.min(1, t / transit, (duration - t) / transit);
    const held: IAutoMovieHumanLimbGoal =
      weight === 1 ? { ...goal, planted: true } : goal;
    return {
      posture: {
        ...bodyPose,
        limbs: {
          ...bodyPose.limbs,
          ...(left ? { leftArm: held } : { rightArm: held }),
        },
      },
      sides,
      held: entry,
      share: ease(weight),
      planned: bodyPose,
    };
  }
  function carries(t: number): boolean {
    return 0 < t && t < duration;
  }

  const carrier: IHumanArmJointTrajectoryCarrier =
    prepareHumanArmJointTrajectoryCarrier(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const pose: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const grip: ReturnType<typeof HumanHand.prepareFrame> =
    HumanHand.prepareFrame(body, side, "grip");
  const miss: number = Math.max(
    0,
    ...[
      ...AutoMovieMotionHumanSignature.times(transit, release),
      release,
    ].map((t: number): number => {
      const bodyPose: IAutoMovieMotionHumanPosture = stairs.posture(t);
      const observed: IAutoMovieMotionHumanPosture = carries(t)
        ? carrier.carry(gripped(t, bodyPose))
        : bodyPose;
      return AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          grip(pose(resolve(observed).pose)).point,
          toPoint(observed.root),
        ),
      );
    }),
  );
  if (miss > MISS)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "rail.point",
      value: rail.point,
      feasible: { kind: "range", minimum: 0, maximum: MISS, unit: "m" },
      reason:
        "the displayed grip misses " +
        rail.point +
        " by " +
        miss.toFixed(3) +
        " m",
      fix: "stage the performer nearer the named rail or choose a nearer grip",
    });
  // The carry, solved at knots from the plan's own posture over the grip's two
  // transits, the stretches the arm is carried on.
  const read: HumanArmJointTrajectoryReader = carrier.prepare(
    [
      { start: 0, end: transit },
      { start: release, end: duration },
    ],
    (t: number): IHumanArmJointTrajectoryInput | undefined =>
      carries(t) ? gripped(t, stairs.posture(t)) : undefined,
    (t: number): IAutoMovieMotionHumanPosture => stairs.posture(t),
  );
  return {
    ...stairs,
    posture: (
      t,
      channels,
      projection,
      evaluation,
    ): IAutoMovieMotionHumanPosture => {
      const bodyPose: IAutoMovieMotionHumanPosture = stairs.posture(
        t,
        channels,
        projection,
        evaluation,
      );
      if (!carries(t) || (channels !== undefined && !channels.includes(arm)))
        return bodyPose;
      const input: IHumanArmJointTrajectoryInput = gripped(t, bodyPose);
      return read(t, input.posture, input.share);
    },
    yields: stairs.yields?.filter(
      (channel) => channel !== arm && channel !== hand,
    ) ?? [
      "head",
      left ? "rightArm" : "leftArm",
      left ? "rightHand" : "leftHand",
    ],
    events: [
      ...stairs.events,
      { name: "railContact", share: transit / duration },
      { name: "railRelease", share: release / duration },
    ].sort((a, b) => a.share - b.share),
    contacts: [
      ...stairs.contacts,
      {
        part: hand,
        kind: "grip",
        support: { kind: "prop", subject, carries: false },
        from: transit / duration,
        to: release / duration,
        load: LOAD,
      },
    ],
  };
}

/*
 * Allowed displayed grip residual, in metres.
 */
const MISS: number = 0.015;

/*
 * Provisional bracing share of the body weight during a rail-assisted flight.
 */
const LOAD: number = 0.12;

/*
 * The longest reach onto and off the rail, seconds (provisional).
 */
const TRANSIT: number = 0.4;

/*
 * The reach's largest share of the climb's duration, so the grip bears over at
 * least three fifths of it (provisional).
 */
const TRANSIT_SHARE: number = 0.2;

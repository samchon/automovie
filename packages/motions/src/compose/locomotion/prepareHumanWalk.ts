import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../../perform/internal/IPreparedLimbGoal";
import { readPreparedLimb } from "../../perform/internal/readPreparedLimb";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanCurve } from "../prepared/prepareHumanCurve";
import { prepareHumanJointTrack } from "../prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../prepared/prepareHumanRootTrack";
import type { IHumanWalkFootKey } from "./IHumanWalkFootKey";
import type { IHumanWalkPlan } from "./IHumanWalkPlan";
import { keyHumanWalkFoot } from "./keyHumanWalkFoot";

/*
 * A planned walk as tracks over a motion: the feet on their prints
 * (`keyHumanWalkFoot`), the root between them and as low as the planted legs
 * need, and the arms against the legs.
 *
 * The legs are closed on their ankles in closed form at each sample, their
 * swivel returning from the entry's to the knee's own plane by the first
 * landing, so nothing is fitted.
 * Parameter context: The occurrence's context.
 * Parameter plan: The footfalls.
 * Parameter arms: The arms' swing and the elbows' spread.
 * Parameter from: The motion's second the first foot leaves.
 * Parameter to: The motion's second the body is last held.
 * Parameter duration: The motion's length, seconds.
 */
export function prepareHumanWalk(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  arms: Pick<IAutoMovieMotionHumanStep.IMeasureLocomote, "armSwing" | "elbows">,
  from: number,
  to: number,
  duration: number,
): IAutoMovieMotionHumanPreparedPart {
  const feet: Readonly<
    Record<AutoMovieHumanSide, readonly IHumanWalkFootKey[]>
  > = {
    left: keyHumanWalkFoot(context.body, plan, "left"),
    right: keyHumanWalkFoot(context.body, plan, "right"),
  };
  return prepareHumanPart({
    tracks: [
      root(context, plan, feet, from, to),
      ...SIDES.flatMap(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedTrack[] => [
          leg(context, side, feet[side], from, to),
          prepareHumanJointTrack({
            from,
            to,
            bone: `${side}Toes`,
            blend: "replace",
            angles: feet[side].map(
              (
                key: IHumanWalkFootKey,
              ): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
                type: key.type,
                time: from + key.time,
                value: { x: key.toes, y: 0, z: 0 },
              }),
            ),
          }),
          ...arm(context, plan, arms, side, from, to),
        ],
      ),
    ],
    events: plan.steps.map(
      (
        step: IHumanWalkPlan.IStep,
        i: number,
        steps: readonly IHumanWalkPlan.IStep[],
      ): IAutoMovieMotionEvent => ({
        name: `${step.side}HeelStrike${
          steps
            .slice(0, i + 1)
            .filter(
              (other: IHumanWalkPlan.IStep): boolean =>
                other.side === step.side,
            ).length
        }`,
        share: (from + step.lands) / duration,
      }),
    ),
    contacts: SIDES.flatMap(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedContact[] =>
        plants(plan, side, from, to, duration),
    ),
    ends: { kind: "standing" },
  });
}

/*
 * The root: over the feet's middle at each landing, swayed toward the stance
 * foot at each mid-swing, and never above what a planted leg reaches.
 */
function root(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  feet: Readonly<Record<AutoMovieHumanSide, readonly IHumanWalkFootKey[]>>,
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedRoot {
  const start: IAutoMovieVector3 = context.entry.posture.root;
  const sway: number = SWAY * context.body.measure.hipHeight;
  const places: IRootKey[] = plan.steps.flatMap(
    (
      step: IHumanWalkPlan.IStep,
      i: number,
      steps: readonly IHumanWalkPlan.IStep[],
    ): IRootKey[] => {
      const before: IAutoMovieVector3 = steps[i - 1]?.middle ?? start;
      const side: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({ yaw: step.heading, pitch: 0, roll: 0 }),
        { x: step.side === "left" ? -sway : sway, y: 0, z: 0 },
      );
      return [
        {
          time: (step.lifts + step.lands) / 2,
          place: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.lerp(before, step.middle, 0.5),
            side,
          ),
          yaw: step.heading,
        },
        { time: step.lands, place: step.middle, yaw: step.heading },
      ];
    },
  );
  return prepareHumanRootTrack({
    from,
    to,
    position: [
      { type: "stop", time: from, value: start },
      ...places.map(
        (key: IRootKey, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: i === places.length - 1 ? "stop" : "pass",
          time: from + key.time,
          value: { ...key.place, y: height(context, key, feet, key.time) },
        }),
      ),
    ],
    rotation: [
      {
        type: "stop",
        time: from,
        value: humanPostureHeading(context.entry.posture),
      },
      ...places.map(
        (
          key: IRootKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: i === places.length - 1 ? "stop" : "pass",
          time: from + key.time,
          value: humanPostureHeading({ yaw: key.yaw, pitch: 0, roll: 0 }),
        }),
      ),
    ],
  });
}

/*
 * One key of the root on the ground.
 */
interface IRootKey {
  /*
   * Seconds from the first foot's leaving.
   */
  time: number;

  /*
   * The floor point, world metres.
   */
  place: IAutoMovieVector3;

  /*
   * The heading, degrees about +Y.
   */
  yaw: number;
}

/*
 * The root's height at a key: the highest from which both legs, bent the least
 * at the knee, reach their ankles, and never above standing.
 */
function height(
  context: IAutoMovieMotionHumanActionContext,
  key: IRootKey,
  feet: Readonly<Record<AutoMovieHumanSide, readonly IHumanWalkFootKey[]>>,
  time: number,
): number {
  const { thigh, shank, hipHeight, hipHalfWidth }: typeof context.body.measure =
    context.body.measure;
  const knee: number = (LEAST * Math.PI) / 180;
  const reach: number = Math.sqrt(
    thigh * thigh + shank * shank + 2 * thigh * shank * Math.cos(knee),
  );
  return Math.min(
    0,
    ...SIDES.map((side: AutoMovieHumanSide): number => {
      const foot: IHumanWalkFootKey | undefined = feet[side].find(
        (other: IHumanWalkFootKey): boolean => other.time === time,
      );
      const ankle: IAutoMovieVector3 = (
        foot ?? before(feet[side], time)
      ).ankle;
      const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        key.place,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({ yaw: key.yaw, pitch: 0, roll: 0 }),
          { x: side === "left" ? hipHalfWidth : -hipHalfWidth, y: 0, z: 0 },
        ),
      );
      const apart: number = AutoMovieEngineVector3.horizontalDistance(
        hip,
        ankle,
      );
      return (
        ankle.y + Math.sqrt(Math.max(0, reach * reach - apart * apart)) - hipHeight
      );
    }),
  );
}

/*
 * A foot's last key at or before a second.
 */
function before(
  keys: readonly IHumanWalkFootKey[],
  time: number,
): IHumanWalkFootKey {
  return keys.reduce(
    (last: IHumanWalkFootKey, key: IHumanWalkFootKey): IHumanWalkFootKey =>
      key.time <= time ? key : last,
  );
}

/*
 * A leg on its foot's keys.
 */
function leg(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  keys: readonly IHumanWalkFootKey[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedLimb {
  const hips: IAutoMovieResolvedBone = context.body.poseResolution
    .resolveMap(context.entry.pose, undefined, new Set(["hips"] as const))
    .get("hips")!;
  const entered: IPreparedLimbGoal = readPreparedLimb(
    context.body,
    `${side}Leg`,
    { position: hips.worldPosition, rotation: hips.worldRotation },
    {
      upper: jointOf(context, `${side}UpperLeg`),
      lower: jointOf(context, `${side}LowerLeg`),
      end: jointOf(context, `${side}Foot`),
    },
  );
  const settled: number = keys[Math.min(2, keys.length - 1)]!.time;
  return {
    type: "limb",
    limb: `${side}Leg`,
    from,
    to,
    position: prepareHumanCurve({
      type: "vector",
      keys: keys.map(
        (key: IHumanWalkFootKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: key.type,
          time: from + key.time,
          value: key.ankle,
        }),
      ),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: keys.map(
        (
          key: IHumanWalkFootKey,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: key.type,
          time: from + key.time,
          value: key.rotation,
        }),
      ),
    }),
    swivel: settling(entered.swivel, from, settled),
    twist: settling(entered.twist, from, settled),
  };
}

/*
 * A value that settles to 0 from its entry.
 */
function settling(
  value: number,
  from: number,
  seconds: number,
): IAutoMovieMotionHumanPreparedLimb["swivel"] {
  return prepareHumanCurve({
    type: "scalar",
    keys: [
      { type: "stop", time: from, value },
      { type: "stop", time: from + seconds, value: 0 },
    ],
  });
}

/*
 * An entry joint's record.
 */
function jointOf(
  context: IAutoMovieMotionHumanActionContext,
  bone: `${AutoMovieHumanSide}${"UpperLeg" | "LowerLeg" | "Foot"}`,
): IAutoMovieMotionHumanActionContext["entry"]["pose"]["joints"][number] {
  return (
    context.entry.pose.joints.find(
      (joint: IAutoMovieMotionHumanActionContext["entry"]["pose"]["joints"][number]): boolean =>
        joint.bone === bone,
    ) ?? { bone, flexion: 0, abduction: 0, twist: 0 }
  );
}

/*
 * An arm's swing against the legs, from the entry's angles to the relaxed
 * ones: the shoulder 15 degrees either way and the elbow 22.5 and 7.5 about it
 * (Perry and Burnfield).
 */
function arm(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  arms: Pick<IAutoMovieMotionHumanStep.IMeasureLocomote, "armSwing" | "elbows">,
  side: AutoMovieHumanSide,
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  return (["UpperArm", "LowerArm"] as const).map(
    (
      part: "UpperArm" | "LowerArm",
    ): IAutoMovieMotionHumanPreparedTrack => {
      const relaxed: readonly [number, number, number] =
        context.body.relaxed[`${side}${part}`] ?? [0, 0, 0];
      const [flexion, abduction, twist]: readonly [number, number, number] =
        context.entry.posture.joints[`${side}${part}`] ?? relaxed;
      const moving: readonly IHumanWalkPlan.IStep[] = plan.steps.slice(0, -1);
      return prepareHumanJointTrack({
        from,
        to,
        bone: `${side}${part}`,
        blend: "replace",
        angles: [
          {
            type: "stop",
            time: from,
            value: { x: flexion, y: abduction, z: twist },
          },
          ...moving.map(
            (
              step: IHumanWalkPlan.IStep,
            ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const ahead: number =
                (arms.armSwing ?? 1) * (step.side === side ? -1 : 1);
              return {
                type: "pass",
                time: from + step.lands,
                value: {
                  x:
                    part === "UpperArm"
                      ? relaxed[0] + SHOULDER * ahead
                      : ELBOW + ELBOW_SWING * ahead,
                  y:
                    relaxed[1] +
                    (part === "UpperArm" ? (arms.elbows ?? 0) : 0),
                  z: relaxed[2],
                },
              };
            },
          ),
          {
            type: "stop",
            time: from + plan.seconds,
            value: { x: relaxed[0], y: relaxed[1], z: relaxed[2] },
          },
        ],
      });
    },
  );
}

/*
 * A foot's plants: before its first step, between each landing and its next
 * leaving, and after its last landing.
 */
function plants(
  plan: IHumanWalkPlan,
  side: AutoMovieHumanSide,
  from: number,
  to: number,
  duration: number,
): IAutoMovieMotionHumanPreparedContact[] {
  const own: readonly IHumanWalkPlan.IStep[] = plan.steps.filter(
    (step: IHumanWalkPlan.IStep): boolean => step.side === side,
  );
  return [0, ...own.map((step: IHumanWalkPlan.IStep): number => step.lands)]
    .map(
      (start: number, i: number): IAutoMovieMotionHumanPreparedContact => ({
        part: `${side}Foot`,
        kind: "plant",
        from: (from + start) / duration,
        to: (own[i] === undefined ? to : from + own[i]!.lifts) / duration,
        support: { kind: "ground" },
      }),
    )
    .filter(
      (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
        contact.to > contact.from,
    );
}

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * The root's sway toward the stance foot, hip heights: 2 cm at the reference
 * hip of 0.93 m (Perry and Burnfield).
 */
const SWAY: number = 0.02 / 0.93;

/*
 * The stance knee's least flexion, degrees (Perry and Burnfield: 5 at contact).
 */
const LEAST: number = 5;

/*
 * The arms' swing, degrees (Perry and Burnfield: the shoulder 15 either way,
 * the elbow 15 to 30).
 */
const SHOULDER: number = 15;
const ELBOW: number = 22.5;
const ELBOW_SWING: number = 7.5;

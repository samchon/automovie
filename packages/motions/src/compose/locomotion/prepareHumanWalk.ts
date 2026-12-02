import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanJointTrack } from "../prepared/prepareHumanJointTrack";
import type { IHumanLegKey } from "../prepared/IHumanLegKey";
import { prepareHumanLegTrack } from "../prepared/prepareHumanLegTrack";
import { prepareHumanPart } from "../prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../prepared/prepareHumanRootTrack";
import type { IHumanWalkFootKey } from "./IHumanWalkFootKey";
import type { IHumanWalkPlan } from "./IHumanWalkPlan";
import { prepareKeyHumanWalkFoot } from "./keyHumanWalkFoot";
import type { IHumanWalkStep } from "./IHumanWalkStep";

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
 * Parameter start: The motion's second the first foot leaves.
 * Parameter duration: The motion's length, seconds.
 */
export function prepareHumanWalk(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  arms: Pick<IAutoMovieMotionHumanStep.IMeasureLocomote, "armSwing" | "elbows">,
  start: number,
  duration: number,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = duration;
  const left: readonly IHumanWalkFootKey[] = prepareKeyHumanWalkFoot(
    context.body,
    "left",
  )(plan);
  const right: readonly IHumanWalkFootKey[] = prepareKeyHumanWalkFoot(
    context.body,
    "right",
  )(plan);
  function sided(
    side: AutoMovieHumanSide,
    bone: "leftToes" | "rightToes",
    keys: readonly IHumanWalkFootKey[],
  ): IAutoMovieMotionHumanPreparedTrack[] {
    return [
      prepareHumanLegTrack(context, {
        side,
        keys: keys.map(
          (key: IHumanWalkFootKey): IHumanLegKey => ({
            type: key.type,
            time: start + key.time,
            ankle: key.ankle,
            rotation: key.rotation,
          }),
        ),
        start,
        end,
        settled: start + keys[1]!.time,
      }),
      prepareHumanJointTrack({
        start,
        end,
        bone,
        blend: "replace",
        angles: keys.map(
          (
            key: IHumanWalkFootKey,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type: key.type,
            time: start + key.time,
            value: { x: key.toes, y: 0, z: 0 },
          }),
        ),
      }),
      ...arm(context, plan, arms, side, start, end),
    ];
  }
  return prepareHumanPart({
    tracks: [
      root(context, plan, left, right, start, end),
      ...sided("left", "leftToes", left),
      ...sided("right", "rightToes", right),
    ],
    // The feet alternate, so a step is its foot's own in half its place.
    events: plan.steps.map(
      (step: IHumanWalkStep, i: number): IAutoMovieMotionEvent => ({
        name: `${step.side}HeelStrike${Math.floor(i / 2) + 1}`,
        ratio: (start + step.lands) / duration,
      }),
    ),
    contacts: [
      ...plants(context, plan, "left", "leftFoot", start, duration),
      ...plants(context, plan, "right", "rightFoot", start, duration),
    ],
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
  left: readonly IHumanWalkFootKey[],
  right: readonly IHumanWalkFootKey[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedRoot {
  const entered: IAutoMovieVector3 = context.entry.posture.root;
  const height: (key: IRootKey) => number = prepareHeight(
    context,
    left,
    right,
  );
  const sway: number = SWAY * context.body.measure.hipHeight;
  const places: IRootKey[] = plan.steps.flatMap(
    (
      step: IHumanWalkStep,
      i: number,
      steps: readonly IHumanWalkStep[],
    ): IRootKey[] => {
      const before: IAutoMovieVector3 = steps[i - 1]?.middle ?? entered;
      const side: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({ yaw: step.heading, pitch: 0, roll: 0 }),
        { x: step.side === "left" ? -sway : sway, y: 0, z: 0 },
      );
      return [
        {
          time: (step.lifts + step.lands) / 2,
          place: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.prepareLerp(before, step.middle)(0.5),
            side,
          ),
          yaw: step.heading,
        },
        { time: step.lands, place: step.middle, yaw: step.heading },
      ];
    },
  );
  return prepareHumanRootTrack({
    start,
    end,
    position: [
      { type: "stop", time: start, value: entered },
      ...places.map(
        (key: IRootKey, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: i === places.length - 1 ? "stop" : "pass",
          time: start + key.time,
          value: { ...key.place, y: height(key) },
        }),
      ),
    ],
    rotation: [
      {
        type: "stop",
        time: start,
        value: humanPostureHeading(context.entry.posture),
      },
      ...places.map(
        (
          key: IRootKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: i === places.length - 1 ? "stop" : "pass",
          time: start + key.time,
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
function prepareHeight(
  context: IAutoMovieMotionHumanActionContext,
  left: readonly IHumanWalkFootKey[],
  right: readonly IHumanWalkFootKey[],
): (key: IRootKey) => number {
  const { thigh, shank, hipHeight, hipHalfWidth }: typeof context.body.measure =
    context.body.measure;
  const knee: number = (LEAST * Math.PI) / 180;
  const reach: number = Math.sqrt(
    thigh * thigh + shank * shank + 2 * thigh * shank * Math.cos(knee),
  );
  function prepareLeg(
    keys: readonly IHumanWalkFootKey[],
    hipAt: IAutoMovieVector3,
  ): (key: IRootKey) => number {
    const before: (time: number) => IHumanWalkFootKey = prepareBefore(keys);
    return (key: IRootKey): number => {
      const { ankle }: IHumanWalkFootKey = before(key.time);
      const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        key.place,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({ yaw: key.yaw, pitch: 0, roll: 0 }),
          hipAt,
        ),
      );
      const apart: number = AutoMovieEngineVector3.horizontalDistance(
        hip,
        ankle,
      );
      return (
        ankle.y + Math.sqrt(Math.max(0, reach * reach - apart * apart)) - hipHeight
      );
    };
  }
  const leftLeg: (key: IRootKey) => number = prepareLeg(left, {
    x: hipHalfWidth,
    y: 0,
    z: 0,
  });
  const rightLeg: (key: IRootKey) => number = prepareLeg(right, {
    x: -hipHalfWidth,
    y: 0,
    z: 0,
  });
  return (key: IRootKey): number =>
    Math.min(0, leftLeg(key), rightLeg(key));
}

/*
 * A foot's first key at a second, or the last key before it where none is
 * there, the first before every key; the keys' seconds ascend.
 */
function prepareBefore(
  keys: readonly IHumanWalkFootKey[],
): (t: number) => IHumanWalkFootKey {
  const from: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      keys.length,
      (index: number): number => keys[index]!.time,
    );
  return (t: number): IHumanWalkFootKey => {
    const at: number = from(t);
    return keys[at]?.time === t ? keys[at]! : keys[Math.max(0, at - 1)]!;
  };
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
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const { relaxed } = context.body;
  const { joints } = context.entry.posture;
  const moving: readonly IHumanWalkStep[] = plan.steps.slice(0, -1);
  const swing: number = arms.armSwing ?? 1;
  function track(
    bone: AutoMovieHumanoidBone,
    hung: readonly [number, number, number],
    entered: readonly [number, number, number] | undefined,
    shoulder: boolean,
  ): IAutoMovieMotionHumanPreparedTrack {
    const [flexion, abduction, twist] = entered ?? hung;
    const spread: number = hung[1] + (shoulder ? (arms.elbows ?? 0) : 0);
    return prepareHumanJointTrack({
      start,
      end,
      bone,
      blend: "replace",
      angles: [
        {
          type: "stop",
          time: start,
          value: { x: flexion, y: abduction, z: twist },
        },
        ...moving.map(
          (
            step: IHumanWalkStep,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const ahead: number = swing * (step.side === side ? -1 : 1);
            return {
              type: "pass",
              time: start + step.lands,
              value: {
                x: shoulder
                  ? hung[0] + SHOULDER * ahead
                  : ELBOW + ELBOW_SWING * ahead,
                y: spread,
                z: hung[2],
              },
            };
          },
        ),
        {
          type: "stop",
          time: start + plan.end,
          value: { x: hung[0], y: hung[1], z: hung[2] },
        },
      ],
    });
  }
  return side === "left"
    ? [
        track(
          "leftUpperArm",
          relaxed.leftUpperArm ?? [0, 0, 0],
          joints.leftUpperArm,
          true,
        ),
        track(
          "leftLowerArm",
          relaxed.leftLowerArm ?? [0, 0, 0],
          joints.leftLowerArm,
          false,
        ),
      ]
    : [
        track(
          "rightUpperArm",
          relaxed.rightUpperArm ?? [0, 0, 0],
          joints.rightUpperArm,
          true,
        ),
        track(
          "rightLowerArm",
          relaxed.rightLowerArm ?? [0, 0, 0],
          joints.rightLowerArm,
          false,
        ),
      ];
}

/*
 * A foot's plants: before its first step, between each landing and its next
 * leaving, and after its last landing.
 */
function plants(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  side: AutoMovieHumanSide,
  part: "leftFoot" | "rightFoot",
  start: number,
  duration: number,
): IAutoMovieMotionHumanPreparedContact[] {
  const own: readonly IHumanWalkStep[] = plan.steps.filter(
    (step: IHumanWalkStep): boolean => step.side === side,
  );
  const firstLift: number = start + own[0]!.lifts;
  const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
  if (context.entry.feet[side].planted && firstLift > 0)
    contacts.push({
      part,
      kind: "plant",
      start: 0,
      end: firstLift / duration,
      support: HumanSupportFrame.contact(context, part),
    });
  for (const [i, step] of own.entries()) {
    const landing: number = start + step.lands;
    const next: IHumanWalkStep | undefined = own[i + 1];
    const release: number = next === undefined ? duration : start + next.lifts;
    // A final landing can occur at the action's exact end and still carry out.
    if (release >= landing)
      contacts.push({
        part,
        kind: "plant",
        start: landing / duration,
        end: release / duration,
        support: { kind: "ground" },
      });
  }
  return contacts;
}

/*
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

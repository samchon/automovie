import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  readFloorEntryPosture,
} from "../../internal/floor-support/readFloorEntryPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareReach as humanHandPrepareReach } from "../hand-placement/human-hand/prepareReach";

/**
 * Move a prone entry through a low aperture with alternating palm support. The
 * chest stays low on its incoming floor pose. Each palm advances, supports the
 * moving torso while it stays at a world point, then releases to the next
 * stroke. Rise with the existing floor get-up.
 * @param context The actor's displayed entry and canonical body.
 * @param frame The level opening's world passage frame.
 * @param near The near side, opening-local metres.
 * @param far The far side, opening-local metres.
 * @returns A low passage exiting prone and clear of the solid.
 */
export function planProneOpening(
  context: IAutoMovieMotionHumanActionContext<object>,
  frame: IHumanFramePrepared,
  near: number,
  far: number,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const entry: IAutoMovieMotionHumanPosture = readFloorEntryPosture(context);
  const rootFrame: IAutoMovieMotionHumanActionContext["entry"]["pose"]["root"] =
    context.entry.pose.root;
  if (
    context.entry.base.kind !== "lying" ||
    rootFrame === undefined ||
    rootFrame === null ||
    AutoMovieEngineQuaternion.rotateVector(rootFrame.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }).y > -PRONE
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      feasible: { kind: "alternatives", values: ["prone"] },
      reason: "the low crawl starts facing the floor",
      fix: "lie down prone on the approach side before entering the aperture",
    });

  const from: IAutoMovieVector3 = frame.local(entry.root);
  const finish: IAutoMovieVector3 = {
    ...from,
    x: 0,
    z: far + body.measure.stature * BEYOND,
  };
  const distance: number = finish.z - from.z;
  if (from.z >= near)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "aperture",
      value: from.z,
      reason: "the prone actor is already beyond the near side of the opening",
      fix: "stage the prone entry on the approach side",
    });
  const forward: IAutoMovieVector3 = humanFrameForward(
    context.entry.posture.yaw,
  );
  const rest: IAutoMovieResolvedBones = preparePoseBones(body)(
    context.entry.pose,
  );

  // Body-scaled provisional stage timing. Keep one hand in its support
  // window through the centre of each pull, with the other hand free.
  const strokes: number = Math.max(
    2,
    Math.ceil(distance / (STROKE * body.measure.forearm)),
  );
  const end: number =
    strokes * STROKE_SECONDS * Math.sqrt(body.measure.hipHeight / STROKE_HIP);
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    { part: "back", kind: "lie", support: { kind: "ground" }, start: 0, end: 1 },
  ];
  const events: IAutoMovieMotionEvent[] = [];
  // One hand's fixed values: its flat shape against the entry's, its palm
  // frame, the wrist that lays the palm on a floor frame, and its bones.
  function support(side: AutoMovieHumanSide): ISupport {
    const left: boolean = side === "left";
    const shape: ReturnType<typeof HumanHandShape> = HumanHandShape(
      side,
      "flat",
    );
    return {
      fingers: Object.keys(shape).map(
        (bone: string): IFinger => {
          const joint = bone as keyof IAutoMovieMotionHumanPosture["joints"];
          const before: readonly [number, number, number] = entry.joints[
            joint
          ] ?? [0, 0, 0];
          const after: readonly [number, number, number] = shape[joint]!;
          return {
            bone: joint,
            before,
            delta: [
              after[0] - before[0],
              after[1] - before[1],
              after[2] - before[2],
            ],
          };
        },
      ),
      palm: humanHandPrepareOffset(body, side, "palm", "flat")(),
      reach: humanHandPrepareReach(body, side, "palm", "flat"),
      shoulder:
        rest[
          left
            ? AutoMovieEngineBoneIndex.leftUpperArm
            : AutoMovieEngineBoneIndex.rightUpperArm
        ]!,
      forearm:
        rest[
          left
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm
        ]!,
      hand:
        rest[
          left
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand
        ]!,
    };
  }
  const leftHand: ISupport = support("left");
  const rightHand: ISupport = support("right");
  const rootAt = AutoMovieEngineVector3.prepareLerp(from, finish);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const placements: IPalmPlacement[] = [];
  for (let index: number = 0; index < strokes; index++) {
    const side: AutoMovieHumanSide = index % 2 === 0 ? "left" : "right";
    const hand: ISupport = side === "left" ? leftHand : rightHand;
    const contactFrom: number = (index + 0.5 - BEAR / 2) / strokes;
    const contactTo: number = (index + 0.5 + BEAR / 2) / strokes;
    const shoulder: IAutoMovieVector3 = frame.local(
      hand.shoulder.worldPosition,
    );
    const point: IAutoMovieVector3 = frame.point({
      x: shoulder.x - from.x + from.x * (1 - (index + 0.5) / strokes),
      y: 0,
      z: shoulder.z + (distance * (index + REACH)) / strokes,
    });
    const wrist = hand.reach({
      point,
      normal: { x: 0, y: -1, z: 0 },
      forward,
    });
    placements.push({
      side,
      hand,
      wrist,
      rotation: AutoMovieEngineQuaternion.prepareSlerp(
        hand.hand.worldRotation,
        wrist.rotation,
      ),
    });
    contacts.push({
      part: `${side}Hand`,
      kind: "plant",
      support: { kind: "ground" },
      start: contactFrom,
      end: contactTo,
    });
    events.push(
      { name: `${side}PalmBearing${index + 1}`, time: contactFrom * end },
      { name: `${side}PalmRelease${index + 1}`, time: contactTo * end },
    );
  }

  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const ratio: number = Math.min(1, Math.max(0, t / end));
    const scaled: number = ratio * strokes;
    const index: number = Math.min(strokes - 1, Math.floor(scaled));
    const u: number = scaled - index;
    const distanceRatio: number = (index + share(u)) / strokes;
    const root: IAutoMovieVector3 = frame.point(rootAt(distanceRatio));
    const base: IAutoMovieMotionHumanPosture = { ...entry, root };
    const mount: number = Math.min(
      1,
      (2 * u) / (1 - BEAR),
      (2 * (1 - u)) / (1 - BEAR),
    );
    if (mount <= 0) return base;

    const { side, hand: held, wrist, rotation } = placements[index]!;
    const { forearm, hand }: ISupport = held;
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      root,
      entry.root,
    );
    const lifted: number = LIFT * Math.sin(Math.PI * mount);
    const weight: number = share(mount);
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      AutoMovieEngineVector3.add(hand.worldPosition, offset),
      wrist.point,
    )(weight);
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...entry.joints };
    for (const { bone, before, delta } of held.fingers)
      joints[bone] = [
        before[0] + delta[0] * weight,
        before[1] + delta[1] * weight,
        before[2] + delta[2] * weight,
      ];
    const goal: IAutoMovieHumanLimbGoal = {
      point: { ...point, y: point.y + lifted },
      rotation: rotation(weight),
      bend: AutoMovieEngineVector3.add(forearm.worldPosition, offset),
      ...(mount === 1 ? { contact: held.palm.point, planted: true } : {}),
    };
    return {
      ...base,
      joints,
      limbs: side === "left" ? { leftArm: goal } : { rightArm: goal },
    };
  };
  return {
    end,
    events,
    contacts,
    base: { kind: "lying" },
    posture,
    yields: [],
  };
}

/**
 * How far beyond the solid the crawl ends, statures (provisional: the feet
 * clear of the far side).
 */
const BEYOND: number = 0.7;

/**
 * The root's advance per palm stroke, forearm lengths (provisional).
 */
const STROKE: number = 0.65;

/**
 * Seconds per stroke for a body of hip height STROKE_HIP, scaled by the square
 * root of the hip height (provisional; Froude-similar timing).
 */
const STROKE_SECONDS: number = 0.48;

/**
 * The hip height at which a stroke takes STROKE_SECONDS, metres (provisional:
 * an average adult).
 */
const STROKE_HIP: number = 0.93;

/**
 * The share of each stroke its palm bears, centred on the stroke (provisional).
 */
const BEAR: number = 0.5;

/**
 * How far into its stroke's advance the palm is placed ahead of the shoulder,
 * strokes (provisional: ahead of the pull's middle).
 */
const REACH: number = 0.72;

/**
 * The palm's lift between strokes, metres (provisional).
 */
const LIFT: number = 0.035;

/**
 * The least downward component of the trunk's forward axis for a prone entry
 * (provisional: about 45 degrees face down).
 */
const PRONE: number = 0.7;
/**
 * One palm stroke: its hand and wrist goal.
 */
interface IPalmPlacement {
  /**
   * The bearing hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The hand's fixed values.
   */
  hand: ISupport;

  /**
   * Its wrist goal with the palm flat on the floor.
   */
  wrist: IAutoMovieMotionHumanHand.IWrist;
  rotation: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp>;
}

/**
 * One hand finger joint: its entry angles and its turn to the flat shape.
 */
interface IFinger {
  bone: keyof IAutoMovieMotionHumanPosture["joints"];
  before: readonly [number, number, number];
  delta: readonly [number, number, number];
}

/**
 * One hand's values fixed by its entry.
 */
interface ISupport {
  /** The finger joints, from the entry to the flat shape. */
  fingers: readonly IFinger[];

  /** The palm's frame under the flat shape. */
  palm: IAutoMovieMotionHumanHand.IFrame;

  /** The wrist that lays the palm on a world frame. */
  reach: (
    target: IAutoMovieMotionHumanHand.IFrame,
  ) => IAutoMovieMotionHumanHand.IWrist;

  /** The upper arm, the forearm and the hand as the entry rests them. */
  shoulder: IAutoMovieResolvedBone;
  forearm: IAutoMovieResolvedBone;
  hand: IAutoMovieResolvedBone;
}

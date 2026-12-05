import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTrick,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareMixHumanPosture } from "../rider-placement/equestrian/prepareMixHumanPosture";
import {
  HumanMountedFrame,
  type IHumanMountedFrameReader,
  humanMountedFrameMove,
  HUMAN_MOUNTED_FRAME_LOCAL,
  prepareHumanMountedFrameContact,
  humanMountedFrameTraced,
} from "../rider-placement/equestrian/HumanMountedFrame";
import { prepareHumanUnseatPoseReach } from "../rider-placement/equestrian/HumanUnseatPose";
import { type IHumanTrickSchedule, type IHumanTrickFigureAt } from "./humanTrickSchedule";
import { prepareHumanTrickSchedule } from "./prepareHumanTrickSchedule";

/**
 * Trick-riding figures (`IAutoMovieMotionHumanTrick`): each figure is a key
 * posture in the seat contact's moving frame whose feet and hands are bound to
 * the trick saddle's own straps, horn and handholds (or a pickup's prop) read
 * where the carrier has them at each second; keys blend by a minimum-jerk share
 * over each transfer and are carried by the seat contact. Every attitude and
 * offset is a provisional stage reading. Register `HumanTrick` to use it.
 */
export const HumanTrick: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTrick> =
  {
    name: "trick",
    interrupts: {},
    plan: planHumanTrick,
  };

/**
 * The law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTrick>;
/**
 * The alternatives of `BindLimb`'s site.
 */
type BindLimb = "leftLeg" | "rightLeg" | "leftArm" | "rightArm";

/**
 * A limb's binding to a carrier contact in a figure.
 */
interface IBind {
  /**
   * The limb.
   */
  limb: BindLimb;

  /**
   * The carrier contact, or `object` for a pickup's prop.
   */
  contact: string;
}

/**
 * A figure's key: its posture in the seat's frame and its limbs' bindings.
 */
interface IBound {
  limb: BindLimb;
  point: (film: number) => IAutoMovieVector3;
}

interface IKey {
  /**
   * The posture, in the seat contact's frame.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The limbs bound to contacts.
   */
  binds: IBind[];
}

/**
 * Admit the figures, lay each key once, then sample.
 */
function planHumanTrick(context: Context): IAutoMovieMotionHumanActionPlan {
  const { on, frame, figures }: IAutoMovieMotionHumanTrick = context.params;
  const schedule: IHumanTrickSchedule = prepareHumanTrickSchedule(
    figures,
  );
  const support: IAutoMovieMotionHumanPropReader = context.prop(on);
  const carrier: IHumanMountedFrameReader = HumanMountedFrame(
    support,
    on,
    frame,
  );
  const origin: IAutoMovieRigidTransform = carrier(context.offset);
  const entry: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
    context.entry.posture,
    origin,
    HUMAN_MOUNTED_FRAME_LOCAL,
  );
  const keys: IKey[] = figures.map((figure) =>
    key(context.body, entry, figure),
  );

  const { starts, duration } = schedule;
  const at: (t: number) => IHumanTrickFigureAt = schedule.at;
  const preparePoint = (
    contact: string,
    figure: IAutoMovieMotionHumanTrick.IFigure,
  ): ((film: number) => IAutoMovieVector3) => {
    if (contact !== "object")
      return prepareHumanMountedFrameContact(support, contact);
    const prop: IAutoMovieMotionHumanPropReader = context.prop(figure.object!);
    return (film: number): IAutoMovieVector3 => prop.frame(film).position;
  };

  // A pickup's prop must lie within the leaning arm's reach at the figure's hold.
  figures.forEach((figure, i: number): void => {
    if (figure.kind !== "pickup") return;
    const film: number = context.offset + starts[i]! + figure.transfer;
    const shown: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
      keys[i]!.posture,
      HUMAN_MOUNTED_FRAME_LOCAL,
      carrier(film),
    );
    const m = context.body.measure;
    const shoulder: IAutoMovieVector3 = AutoMovieEngineVector3.add(shown.root, {
      x: 0,
      y: m.shoulderHeight - m.hipHeight,
      z: 0,
    });
    const gap: number = AutoMovieEngineVector3.distance(
      shoulder,
      preparePoint("object", figure)(film),
    );
    const reach: number =
      m.upperArm + m.forearm + m.hand + (m.shoulderHeight - m.hipHeight);
    if (gap > reach)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `figures.${i}.object`,
        value: gap,
        feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
        reason: `the prop lies ${gap.toFixed(3)} m from the leaning shoulder, beyond the arm's ${reach.toFixed(3)} m`,
        fix: "ride the horse nearer the prop",
      });
  });

  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  keys.forEach((k: IKey, i: number): void => {
    const from: number = (starts[i]! + figures[i]!.transfer) / duration;
    const to: number = i + 1 < figures.length ? starts[i + 1]! / duration : 1;
    if (figures[i]!.kind === "seat")
      contacts.push({
        part: "seat",
        kind: "seat",
        start: from,
        end: to,
        support: { kind: "prop", subject: on },
      });
    for (const bind of k.binds)
      contacts.push({
        part:
          bind.limb === "leftLeg"
            ? "leftFoot"
            : bind.limb === "rightLeg"
              ? "rightFoot"
              : bind.limb === "leftArm"
                ? "leftHand"
                : "rightHand",
        kind:
          bind.limb === "leftLeg" || bind.limb === "rightLeg"
            ? "plant"
            : "grip",
        start: from,
        end: to,
        support:
          bind.contact === "object"
            ? { kind: "prop", subject: figures[i]!.object! }
            : { kind: "prop", subject: on },
      });
  });
  // Each key's bound limbs with the reader of their contact's place, and the reach of each arm.
  const reachLeft = prepareHumanUnseatPoseReach("left");
  const reachRight = prepareHumanUnseatPoseReach("right");
  const bound: IBound[][] = keys.map((k: IKey, i: number): IBound[] =>
    k.binds.map(
      (bind: IBind): IBound => ({
        limb: bind.limb,
        point: preparePoint(bind.contact, figures[i]!),
      }),
    ),
  );
  // Each figure's blend from the key before it, prepared once.
  const mixes: ((weight: number) => IAutoMovieMotionHumanPosture)[] = keys.map(
    (k: IKey, i: number): ((weight: number) => IAutoMovieMotionHumanPosture) =>
      prepareMixHumanPosture(
        i === 0 ? legsOnly(entry) : keys[i - 1]!.posture,
        k.posture,
      ),
  );
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: schedule.events,

    contacts,
    base: context.entry.base,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const film: number = context.offset + clamped;
      const { index, ratio } = at(clamped);
      const now: IAutoMovieRigidTransform = carrier(film);
      let shown: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
        mixes[index]!(ratio),
        HUMAN_MOUNTED_FRAME_LOCAL,
        now,
      );
      // Bound limbs take their contacts as the figure arrives.
      for (const { limb, point } of bound[index]!) {
        const p: IAutoMovieVector3 = point(film);
        if (limb === "leftArm") shown = reachLeft(shown, p, ratio);
        else if (limb === "rightArm") shown = reachRight(shown, p, ratio);
        else {
          const goal: IAutoMovieHumanLimbGoal | undefined =
            limb === "leftLeg" ? shown.limbs.leftLeg : shown.limbs.rightLeg;
          const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.add(p, {
            x: 0,
            y: context.body.measure.ankleHeight,
            z: 0,
          });
          const placed: IAutoMovieHumanLimbGoal = {
            point:
              goal === undefined
                ? ankle
                : AutoMovieEngineVector3.prepareLerp(goal.point, ankle)(ratio),
            // The knee bends toward a point ahead of the foot at the knee's height.
            bend: AutoMovieEngineVector3.add(
              ankle,
              AutoMovieEngineQuaternion.rotateVector(now.rotation, {
                x: 0,
                y: context.body.measure.shank,
                z: context.body.measure.shank,
              }),
            ),
            planted: ratio >= 1,
          };
          shown = {
            ...shown,
            limbs:
              limb === "leftLeg"
                ? { ...shown.limbs, leftLeg: placed }
                : { ...shown.limbs, rightLeg: placed },
          };
        }
      }
      return shown;
    },
  };
  // A pickup's arms, the horn hand and the reaching hand, are laid as planned trajectories over its figure: the reach in its transfer and the hold; after the hold the arms keep the angles their trajectory ended with, carried into the next figure.
  const pickups: number[] = figures.flatMap((figure, i: number): number[] =>
    figure.kind === "pickup" ? [i] : [],
  );
  if (pickups.length === 0) return goals;
  if (pickups.length > 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "figures",
      value: pickups,
      feasible: null,
      reason: "trick riding takes one pickup an act",
      fix: "split the pickups into acts of their own",
    });
  const p: number = pickups[0]!;
  const ready: number = starts[p]! + figures[p]!.transfer;
  const relax: number = ready + figures[p]!.hold;
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: starts[p]!,
    ready,
    relax,
    end: relax,
  };
  const side: AutoMovieHumanSide = figures[p]!.side ?? "left";
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return humanMountedFrameTraced(
    goals,
    carrier,
    context.offset,
    (local: IAutoMovieMotionHumanActionPlan) =>
      trajectoryArmGoal({
        context,
        plan: local,
        side,
        span,
        with: [
          {
            side: other,
            span,
          },
        ],
      }),
  );
}

/**
 * A posture with its leg goals only: the arms are laid by the act's trajectory,
 * never by goals carried from the entry.
 */
function legsOnly(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  return {
    ...posture,
    limbs: {
      ...(posture.limbs.leftLeg === undefined
        ? {}
        : { leftLeg: posture.limbs.leftLeg }),
      ...(posture.limbs.rightLeg === undefined
        ? {}
        : { rightLeg: posture.limbs.rightLeg }),
    },
  };
}

/**
 * A figure's key posture in the seat's frame and its bindings.
 */
function key(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  figure: IAutoMovieMotionHumanTrick.IFigure,
): IKey {
  const m = body.measure;
  const side: AutoMovieHumanSide = figure.side ?? "left";
  const sign: number = side === "left" ? 1 : -1;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const base: IAutoMovieMotionHumanPosture = {
    ...entry,
    limbs: {},
    joints: {},
  };
  if (figure.kind === "seat") return { posture: legsOnly(entry), binds: [] };
  if (figure.kind === "hippodrome")
    return {
      posture: {
        ...base,
        root: { x: 0, y: m.hipHeight, z: -0.15 },
        yaw: 0,
        pitch: 0,
        roll: 0,
      },
      binds: [
        { limb: "leftLeg", contact: "hippodrome" },
        { limb: "rightLeg", contact: "hippodrome" },
      ],
    };
  if (figure.kind === "sideDrag")
    return {
      posture: {
        ...base,
        root: { x: sign * (m.hipHalfWidth + 0.35), y: -m.thigh, z: 0.05 },
        yaw: 0,
        pitch: 0,
        roll: -sign * 150,
      },
      binds: [{ limb: `${side}Leg`, contact: `${side}Strap` }],
    };
  if (figure.kind === "backDrag")
    return {
      posture: {
        ...base,
        root: { x: 0, y: -0.1, z: -0.65 },
        yaw: 0,
        pitch: -150,
        roll: 0,
      },
      binds: [
        { limb: "leftLeg", contact: "leftStrap" },
        { limb: "rightLeg", contact: "rightStrap" },
      ],
    };
  return {
    posture: {
      ...base,
      root: { x: sign * 0.25, y: 0.05, z: -0.1 },
      yaw: 0,
      pitch: 30,
      roll: -sign * 70,
    },
    binds: [
      { limb: `${other}Arm`, contact: "horn" },
      { limb: `${other}Leg`, contact: `${other}Strap` },
      { limb: `${side}Arm`, contact: "object" },
    ],
  };
}

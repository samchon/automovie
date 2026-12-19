import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { declareHumanReachMeet } from "../reach/declareHumanReachMeet";
import { declareHumanTargetFrame } from "../reference-frames/declareHumanTargetFrame";
import { GESTURE_ARMS } from "./GESTURE_ARMS";
import { GESTURE_STROKES } from "./GESTURE_STROKES";
import { GESTURE_TEMPO } from "./GESTURE_TEMPO";
import type { IGestureArm } from "./IGestureArm";
import type { IGestureStroke } from "./IGestureStroke";
import { declareGestureArm } from "./declareGestureArm";
import { declareGestureEmblem } from "./declareGestureEmblem";
import { declareGestureJoints } from "./declareGestureJoints";
import { declareGestureTouch } from "./declareGestureTouch";

type Instant = IAutoMovieMotionHumanGesture.Instant;

/** The rule an unnamed hand takes: the performer's dominant one. */
const DOMINANT_HAND: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "hand" };

/**
 * State a gesture as its four phases and the operations on them.
 *
 * Without a named hand, each side is stated and the compiler performs the
 * performer's dominant one.
 */
export function declareHumanGesture(
  props: IAutoMovieMotionHumanGesture.IParams,
): IAutoMovieMotionHumanGesture.IStroke {
  if (props.hand !== undefined) return declareHumanGestureSide(props, props.hand);
  const left: IAutoMovieMotionHumanGesture.IStroke = declareHumanGestureSide(props, "left");
  const right: IAutoMovieMotionHumanGesture.IStroke = declareHumanGestureSide(props, "right");
  return {
    clock: {
      ...right.clock,
      phases: right.clock.phases.map((
        phase: IAutoMovieMotionHumanPhases.IPhase<IAutoMovieMotionHumanGesture.Phase>,
        index: number,
      ): IAutoMovieMotionHumanPhases.IPhase<IAutoMovieMotionHumanGesture.Phase> => ({
        ...phase,
        length: { type: "sided", by: DOMINANT_HAND, left: left.clock.phases[index]!.length, right: phase.length },
      })),
    },
    operations: right.operations.map((
      operation: IAutoMovieMotionHumanOperand<Instant>,
      index: number,
    ): IAutoMovieMotionHumanOperand<Instant> => ({
      type: "sided",
      by: DOMINANT_HAND,
      left: left.operations[index]!,
      right: operation,
    })),
  };
}

/**
 * A gesture with a named hand.
 *
 * A hand is timed by how far it travels. A bow goes down 60 degrees in 1.21 s
 * and up in 1.38 s (Kawabata et al. 2009, ISBS 27, Table 2). A head, shoulder
 * or trunk gesture prepares and retracts in the `gesture.travel` default.
 */
function declareHumanGestureSide(
  props: IAutoMovieMotionHumanGesture.IParams,
  hand: AutoMovieHumanSide,
): IAutoMovieMotionHumanGesture.IStroke {
  const { kind, effort, manner }: IAutoMovieMotionHumanGesture.IParams = props;
  const stroke: IGestureStroke = GESTURE_STROKES[kind];
  const count: number = props.count ?? stroke.count;
  const arm: IGestureArm | undefined = GESTURE_ARMS[kind];
  const both: boolean = arm?.both === true || kind === "palmsTogether";
  const reach: IAutoMovieMotionHumanOperand<Instant> | undefined = reached();
  const travel: IAutoMovieMotionHumanPhases.Length = travelled();
  return {
    clock: {
      phases: [
        {
          name: "prepare",
          length: varied(kind === "bow" ? bowed(1.21) : travel),
        },
        {
          name: "strokeStart",
          length: { type: "part", of: stroke.seconds, share: count },
        },
        { name: "strokeEnd", length: props.hold ?? 0, still: true },
        {
          name: "retract",
          length: varied(kind === "bow" ? bowed(1.38) : travel),
        },
      ],
      ...(effort === undefined && manner === undefined
        ? {}
        : {
            manner: { ...manner, ...(effort === undefined ? {} : { effort }) },
          }),
    },
    operations: [
      ...declareGestureJoints(props, hand, count),
      ...(reach === undefined ? [] : [reach]),
      ...emblem(),
    ],
  };

  /** A transport with the gesture's own spread. */
  function varied(
    of: IAutoMovieMotionHumanPhases.Length,
  ): IAutoMovieMotionHumanPhases.Length {
    return {
      type: "part",
      of,
      share: { type: "range", range: GESTURE_TEMPO },
    };
  }

  /** The bow's depth at the pace of 60 degrees in the measured seconds. */
  function bowed(seconds: number): IAutoMovieMotionHumanPhases.Length {
    return {
      type: "paced",
      amount: props.depth ?? 30,
      pace: { amount: 60, seconds },
    };
  }

  function reached(): IAutoMovieMotionHumanOperand<Instant> | undefined {
    if (kind === "point" && props.target !== undefined)
      return {
        type: "reachPoint",
        props: {
          side: hand,
          target: declareHumanTargetFrame(props.target),
          times: { point: "strokeStart", relax: "end" },
        },
      };
    if (
      kind === "touchFace" ||
      kind === "pushGlasses" ||
      kind === "scratchHead"
    )
      return declareGestureTouch(props, hand, count);
    if (kind === "palmsTogether")
      return declareHumanReachMeet({
        contact: "palms",
        // Ahead of the chest, the fingers up and forward (provisional).
        site: {
          type: "proportional",
          of: { type: "root" },
          axes: "heading",
          y: { shares: { chestHeight: 1, upperArm: -0.05, forearm: -0.05 } },
          z: { shares: { upperArm: 0.46, forearm: 0.46 } },
          facing: { z: { x: 0, y: 0.5, z: 0.866 }, y: { x: 0, y: 1, z: 0 } },
        },
        times: { contact: "strokeStart", release: "retract", back: "end" },
      });
    if (arm === undefined) return undefined;
    return both
      ? {
          type: "reachBoth",
          props: {
            left: declareGestureArm(arm, props, "left", count),
            right: declareGestureArm(arm, props, "right", count),
          },
        }
      : {
          type: "reachArm",
          props: declareGestureArm(arm, props, hand, count),
        };
  }

  function travelled(): IAutoMovieMotionHumanPhases.Length {
    if (reach === undefined) return { type: "default", key: "gesture.travel" };
    if (reach.type !== "reachArm" && reach.type !== "reachBoth")
      return { type: "operation", operation: reach, end: "strokeStart" };
    const moved: IAutoMovieMotionHumanPartReachArm<Instant>["props"] =
      reach.type === "reachArm" ? reach.props : reach.props.left;
    const { effector, target }: IAutoMovieMotionHumanReachGoalStage["goal"] = (
      moved.stages[0] as IAutoMovieMotionHumanReachGoalStage<Instant>
    ).goal;
    return {
      type: "transport",
      reach: {
        type: "effector",
        limb: moved.side === "left" ? "leftArm" : "rightArm",
        side: moved.side,
        target,
        effector,
      },
    };
  }

  function emblem(): readonly IAutoMovieMotionHumanOperand<Instant>[] {
    const { shape }: IAutoMovieMotionHumanGesture.IParams = props;
    if (shape === undefined || reach === undefined) return [];
    const sides: readonly AutoMovieHumanSide[] = both
      ? ["left", "right"]
      : [hand];
    return sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand<Instant> => ({
        type: "handSequence",
        props: {
          side,
          start: "prepare",
          keys: (["strokeStart", "retract"] as const).map((time) => ({
            time,
            digits: declareGestureEmblem(shape),
            stop: true,
          })),
          back: "end",
        },
      }),
    );
  }
}

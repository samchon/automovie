import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPhasesSpan,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanGesture } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { keyJoints } from "../layered-action/keyJoints";
import { performLayered } from "../layered-action/performLayered";
import { DANCE_FOOT } from "./DANCE_FOOT";
import { STILL } from "./STILL";
import { actOnFoot } from "./actOnFoot";

/**
 * Degrees the neck and the head each turn ahead of the body. Together they lead
 * a change of heading by up to about 25 degrees (Imai, Moore, Raphan and Cohen
 * 2001, Exp Brain Res 136(1):1).
 */
const LEAD: number = 12.5;

/**
 * Degrees of a free arm carried through a turn (provisional: a motion capture of
 * dancers turning on the spot is missing).
 */
const CARRIAGE: Record<"shoulder" | "abduction" | "elbow", number> = {
  shoulder: 50,
  abduction: 20,
  elbow: 45,
};

/** Turn once around one ball in steps on the beat, free-armed or under a hand. */
export function danceTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDanceTurn>,
): ReturnType<typeof performLayered> {
  return context.params.kind === "spin" ? spin(context) : underarm(context);
}

type Context =
  IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDanceTurn>;

type SpinInstant = "start" | "pivot" | "turning" | "turned" | "end";

function spin(context: Context): ReturnType<typeof performLayered> {
  const { count, side }: AutoMovieMotionHumanWorkout.IDanceTurn = context.params;
  return performLayered<SpinInstant>(context, {
    timing: {
      phases: [
        { name: "pivot", length: beats(context, 1), fixed: true },
        { name: "turning", length: beats(context, count - 1), fixed: true },
        { name: "turned", length: beats(context, 1), still: true, fixed: true },
      ],
    },
    body: [
      actOnFoot(side, (pivot) => turnAbout(pivot, count, "pivot", "turning")),
    ],
    limbs: [
      carryArm("left", ["start", "turning", "turned", "end"]),
      carryArm("right", ["start", "turning", "turned", "end"]),
      actOnFoot(side, (pivot) =>
        leadHead(pivot, "start", "turned", { start: "pivot", end: "turning" }),
      ),
    ],
    interrupts: defineHumanCuts({
      rows: [
        { target: "any", window: { start: "turned", end: 1 }, blend: "smooth" },
      ],
    }),
  });
}

type UnderarmInstant = IAutoMovieMotionHumanGesture.Instant | "turning";

function underarm(context: Context): ReturnType<typeof performLayered> {
  const { count, side }: AutoMovieMotionHumanWorkout.IDanceTurn = context.params;
  const left: IAutoMovieMotionHumanGesture.IStroke = raise("left");
  const right: IAutoMovieMotionHumanGesture.IStroke = raise("right");
  return performLayered<UnderarmInstant>(context, {
    timing: {
      phases: [
        { name: "prepare", length: gestured(0), fixed: true },
        { name: "strokeStart", length: gestured(1), fixed: true },
        { name: "strokeEnd", length: beats(context, 1), fixed: true },
        { name: "turning", length: beats(context, count - 1), fixed: true },
        { name: "retract", length: gestured(3), fixed: true },
      ],
    },
    body: [
      actOnFoot(side, (pivot) =>
        turnAbout(pivot, count, "strokeEnd", "turning"),
      ),
    ],
    limbs: [
      ...left.operations.map(
        (operation, index): IAutoMovieMotionHumanOperand<UnderarmInstant> =>
          actOnFoot(side, (pivot) =>
            pivot === "left" ? operation : right.operations[index]!,
          ),
      ),
      actOnFoot(side, (pivot) =>
        carryArm(AutoMovieMotionHumanDominance.other(pivot), [
          "strokeStart",
          "strokeEnd",
          "retract",
          "end",
        ]),
      ),
      actOnFoot(side, (pivot) =>
        leadHead(pivot, "strokeEnd", "retract", {
          start: "strokeEnd",
          end: "turning",
        }),
      ),
    ],
    interrupts: defineHumanCuts({
      rows: [
        { target: "any", window: { start: "retract", end: 1 }, blend: "smooth" },
      ],
    }),
  });

  /** One phase of the hand's own gesture. */
  function gestured(index: number): IAutoMovieMotionHumanPhases.Length {
    const lengths: Record<"left" | "right", IAutoMovieMotionHumanPhases.Length> =
      {
        left: left.clock.phases[index]!.length,
        right: right.clock.phases[index]!.length,
      };
    return side === undefined
      ? { type: "sided", by: DANCE_FOOT, ...lengths }
      : lengths[side];
  }
}

function raise(hand: AutoMovieHumanSide): IAutoMovieMotionHumanGesture.IStroke {
  return AutoMovieMotionHumanGesture.prepareStroke({ kind: "raiseHand", hand });
}

/** Whole beats of the dance. */
function beats(
  { params: { bpm = 120 } }: Context,
  amount: number,
): IAutoMovieMotionHumanPhases.Length {
  return { type: "paced", amount, pace: { amount: bpm, seconds: 60 } };
}

/** Step a full turn around the pivot's ball, toward the pivot's own side. */
function turnAbout<Instant extends string>(
  pivot: AutoMovieHumanSide,
  count: number,
  start: Instant,
  end: Instant,
): IAutoMovieMotionHumanOperand<Instant> {
  return AutoMovieMotionHumanStep.shuffle({
    travel: STILL,
    first: AutoMovieMotionHumanDominance.other(pivot),
    start,
    end,
    count,
    turn: (pivot === "right" ? -360 : 360) / count,
    pivot,
  });
}

/** Turn the neck and the head into the turn ahead of the body. */
function leadHead<Instant extends string>(
  pivot: AutoMovieHumanSide,
  start: Instant,
  end: Instant,
  beat: IAutoMovieMotionPhasesSpan<Instant>,
): IAutoMovieMotionHumanOperand<Instant> {
  const twist: number = pivot === "right" ? -LEAD : LEAD;
  return AutoMovieMotionHumanPose.add({
    start,
    end,
    rise: beat,
    fall: beat,
    angles: { neck: [0, 0, twist], head: [0, 0, twist] },
  });
}

/** Carry a free arm rounded before the waist between the middle two instants. */
function carryArm<Instant extends string>(
  side: AutoMovieHumanSide,
  [start, carried, lowered, end]: readonly [Instant, Instant, Instant, Instant],
): IAutoMovieMotionHumanOperand<Instant> {
  const joints: Parameters<typeof keyJoints>[1] = {
    [`${side}UpperArm`]: [CARRIAGE.shoulder, CARRIAGE.abduction, 0],
    [`${side}LowerArm`]: [CARRIAGE.elbow, 0, 0],
  };
  return AutoMovieMotionHumanPose.keys({
    frame: "entry",
    channels: [side === "left" ? "leftArm" : "rightArm"],
    keys: [
      keyJoints(start),
      keyJoints(carried, joints),
      { ...keyJoints(lowered, joints), stop: true },
      keyJoints(end),
    ],
  });
}

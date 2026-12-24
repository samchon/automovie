import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesTravel,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { handDigits } from "../hand/handDigits";
import { reachLength } from "../play/reachLength";
import type { IHandPhrase } from "./IHandPhrase";
import type { IHandPlace } from "./IHandPlace";
import { handPlace } from "./handPlace";

type Arm = IAutoMovieMotionHumanPartReachArm<string>["props"];
type Stage = IAutoMovieMotionHumanReach.IStage<string>;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Lay the beats of a hand phrase on one clock and bind each hand to them.
 *
 * Every place is a goal the compiler measures and reaches; the phrase states
 * only their order and what each beat is made of.
 *
 * @todo Waits for a declaration repeated n times or on each cue as data. Then a beat
 *   that recurs is stated once, and only the places that differ are listed.
 */
export function handPhrase(props: IHandPhrase): handPhrase.IPhrase {
  const { beats, retract, stays, arms: attitudes = {}, manner } = props;
  const back: string | undefined = stays === undefined
    ? (props.back ?? "end")
    : undefined;
  const marks: readonly IMarks[] = beats.map(({ name, repeat, hold }, i) => {
    const end: string = repeat === undefined ? name : `${name}End`;
    const leave: string = stays !== undefined && i === beats.length - 1
      ? "end"
      : `${name}Leave`;
    return { arrive: name, end, leave: hold === undefined ? end : leave };
  });
  const phases: Phase[] = [];
  /** Where each hand was last brought. */
  const last = new Map<AutoMovieHumanSide, IHandPhrase.IHand>();
  for (const [i, { hands, approach, repeat, hold }] of beats.entries()) {
    const { arrive, end } = marks[i]!;
    phases.push({
      name: i === 0 ? "prepare" : marks[i - 1]!.leave,
      ...travelled(approach, hands.map((hand) => way(last.get(hand.side), hand))),
    });
    for (const hand of hands) last.set(hand.side, hand);
    if (repeat !== undefined)
      phases.push({
        name: arrive,
        length: "within" in repeat
          ? repeat.within
          : { type: "paced", amount: repeat.count, pace: { amount: 1, seconds: repeat.cycle } },
        fixed: true,
      });
    if (hold !== undefined)
      phases.push({ name: end, length: hold, still: true, fixed: true });
  }
  if (stays === undefined) phases.push({
    name: marks[marks.length - 1]!.leave,
    ...travelled(retract ?? beats[0]!.approach, [...last.values()].map((hand) => way(undefined, hand))),
  });

  const arms = SIDES.filter((side) => last.has(side)).map((side) => ({
    ...attitudes[side],
    ...arm(side, beats, marks, back),
  }));
  const [left, right] = arms;
  const operations: IAutoMovieMotionHumanOperand<string>[] = [
    ...(left === undefined ? [] : [right === undefined
      ? AutoMovieMotionHumanReach.arm(left)
      : AutoMovieMotionHumanReach.both({ left, right })]),
    ...SIDES.flatMap((side) => fingers(side, beats, marks, back)),
  ];
  return {
    clock: { phases, ...(manner === undefined ? {} : { manner }) },
    operations,
  };
}

/** Companion types of {@link handPhrase}. */
export namespace handPhrase {
  /** A phrase as its phases and what the hands do on them. */
  export interface IPhrase {
    /** The phases, from `prepare` through each beat to the return. */
    readonly clock: IAutoMovieMotionHumanPhases.ISequence<string, string>;

    /** What the hands and their digits do, between `start` and `end`. */
    readonly operations: readonly IAutoMovieMotionHumanOperand<string>[];
  }
}

/** The instants of one beat; two of them are one name where nothing lies between. */
interface IMarks {
  /** The hands arrive. */
  arrive: string;
  /** The strokes are over. */
  end: string;
  /** The hold is over. */
  leave: string;
}

/** A phase as long as the longest way of the hands that move in it. */
function travelled(
  authored: IHandPhrase.Way | undefined,
  ways: readonly IAutoMovieMotionHumanPhasesTravel[],
): Pick<Phase, "length" | "fixed"> {
  if (
    typeof authored === "number" ||
    (authored !== undefined &&
    "type" in authored)
  )
    return { length: authored, fixed: true };
  const [first, ...others] = ways.map((reach) =>
    reachLength(authored, { type: "transport", reach }),
  );
  return {
    length: others.length === 0
      ? first!
      : { type: "longest", of: [first!, ...others] },
  };
}

/** The way of a hand from its last place, or from the posture it entered in. */
function way(
  from: IHandPhrase.IHand | undefined,
  hand: IHandPhrase.IHand,
): IAutoMovieMotionHumanPhasesTravel {
  const { side, at } = hand;
  const surface = surfaceOf(hand, at);
  const target = frameOf(side, at, surface);
  return from === undefined
    ? AutoMovieMotionHumanReach.travel({
        limb: side === "left" ? "leftArm" : "rightArm",
        side,
        target,
        effector: { type: "hand", side, surface },
      })
    : {
        type: "frames",
        from: frameOf(side, from.at, surfaceOf(from, from.at)),
        to: target,
      };
}

/** One arm through every beat that names its hand, staying where a beat leaves it out. */
function arm(
  side: AutoMovieHumanSide,
  beats: readonly IHandPhrase.IBeat[],
  marks: readonly IMarks[],
  back: string | undefined,
): Arm {
  const used = usesOf(side, beats);
  const first: number = used[0]!.index;
  return {
    side,
    ...(first === 0 ? {} : { start: marks[first - 1]!.leave }),
    ...(back === undefined ? {} : { back }),
    stages: used.flatMap(({ index, hand, repeat }, i): Stage[] => {
      const { arrive, end } = marks[index]!;
      const until: string = marks[(used[i + 1]?.index ?? beats.length) - 1]!.leave;
      const from = goalOf(hand, hand.at, hand.touch);
      const goal = (start: string): Stage => ({
        type: "goal",
        start,
        ...(start === until ? {} : { end: until }),
        goal: from,
        ...(hand.touch === undefined ? {} : { touch: true }),
      });
      if (repeat !== undefined && hand.trace !== undefined) {
        const { path, stay } = hand.trace;
        return [
          // The arm goes straight to the path's first point.
          { type: "goal", start: arrive, goal: from },
          {
            type: "trace",
            start: arrive,
            end,
            path,
            frame: from.target,
            align: from.align,
            ...(hand.touch === undefined ? {} : {
              contact: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
            }),
          },
          ...(stay === undefined || end === until ? [] : [{
            type: "goal" as const,
            start: end,
            end: until,
            goal: goalOf(hand, stay, hand.touch),
          }]),
        ];
      }
      if (repeat === undefined || hand.to === undefined) return [goal(arrive)];
      return [
        { type: "goal", start: arrive, goal: from, ...(hand.touch === undefined ? {} : { touch: true }) },
        {
          type: "stroke",
          start: arrive,
          end,
          count: repeat.count,
          stroke: { type: "between", from, to: goalOf(hand, hand.to, hand.touchTo) },
          ...(hand.events === undefined ? {} : { events: hand.events }),
        },
        ...(end === until ? [] : [goal(end)]),
      ];
    }),
  };
}

/** The digits of one hand over the beats that shape them. */
function fingers(
  side: AutoMovieHumanSide,
  beats: readonly IHandPhrase.IBeat[],
  marks: readonly IMarks[],
  back: string | undefined,
): readonly IAutoMovieMotionHumanOperand<string>[] {
  const shown = usesOf(side, beats).filter(
    ({ hand }) => hand.fingers !== undefined,
  );
  if (shown.length === 0) return [];
  const first: number = shown[0]!.index;
  return [
    AutoMovieMotionHumanHand.sequence<string>({
      side,
      ...(first === 0 ? {} : { start: marks[first - 1]!.leave }),
      ...(back === undefined ? {} : { back }),
      keys: shown.flatMap(
        (
          { index, hand },
          i,
        ): IAutoMovieMotionHumanHand.ISequenceKey<string>[] => {
          const digits = handDigits(side, hand.fingers!);
          const { arrive } = marks[index]!;
          const until: string = marks[(shown[i + 1]?.index ?? beats.length) - 1]!.leave;
          return [
            { time: arrive, digits, stop: true },
            ...(until === arrive ? [] : [{ time: until, digits, stop: true }]),
          ];
        },
      ),
    }),
  ];
}

/** The beats that name one hand, with their place in the phrase. */
function usesOf(side: AutoMovieHumanSide, beats: readonly IHandPhrase.IBeat[]) {
  return beats.flatMap(({ hands, repeat }, index) =>
    hands.filter((hand) => hand.side === side).map((hand) => ({
      index,
      hand,
      repeat,
    })),
  );
}

function goalOf(
  hand: IHandPhrase.IHand,
  at: IHandPlace | IAutoMovieMotionFrameTarget,
  touch: true | undefined,
): IAutoMovieMotionHumanEffectorGoal {
  const { side } = hand;
  const surface = surfaceOf(hand, at);
  return {
    effector: { type: "hand", side, surface },
    target: frameOf(side, at, surface),
    align: touch === undefined ? "frame" : "contact",
  };
}

/** The part of the hand that takes a place: its shown surface, or the wrist at the end of a stretched arm. */
function surfaceOf(
  { surface = "palm" }: IHandPhrase.IHand,
  at: IHandPlace | IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanHand.Surface {
  return !("type" in at) && at.from !== undefined && "reach" in at.from
    ? "wrist"
    : surface;
}

function frameOf(
  side: AutoMovieHumanSide,
  at: IHandPlace | IAutoMovieMotionFrameTarget,
  surface: IAutoMovieMotionHumanHand.Surface,
): IAutoMovieMotionFrameTarget {
  return "type" in at ? at : handPlace(side, at, surface);
}

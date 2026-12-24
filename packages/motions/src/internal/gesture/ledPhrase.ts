import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { handDigits } from "../hand/handDigits";
import { materialGrip } from "../play/materialGrip";
import type { IHandPhrase } from "./IHandPhrase";
import { handPhrase } from "./handPhrase";
import { handPlace } from "./handPlace";

type Operand = IAutoMovieMotionHumanOperand<string>;

/** A beat that names one hand, with its place in the phrase. */
interface IUse {
  readonly index: number;
  readonly hand: IHandPhrase.IHand;
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Lay the beats of a hand phrase as {@link handPhrase} does, with hands that hold a soft
 * thing and lead it from one beat to another.
 *
 * The fingers of a leading hand close at the beat `from` and open as the beat `to` is over.
 * The scene stages the thing so that its place is there then. Between them the place goes where the beats bring the hand,
 * and the rest of the thing follows by its own weight and stiffness. A leading hand makes no
 * strokes.
 *
 * @todo Waits for a target that is a place of a soft thing where it is at that instant. Then
 *   the hand comes to the thing instead of to the beat's place.
 *
 * @param phrase The beats, with a name for each.
 * @param leads What each hand leads, at most one thing a hand.
 * @returns The phases and the operations of the phrase.
 */
export function ledPhrase(
  phrase: IHandPhrase,
  leads: readonly ledPhrase.ILead[],
): handPhrase.IPhrase {
  const whole = handPhrase(phrase);
  if (leads.length === 0) return whole;
  const free = SIDES.filter((side) =>
    leads.every((lead) => lead.side !== side),
  );
  const others = handPhrase({
    ...phrase,
    beats: phrase.beats.map((beat) => ({
      ...beat,
      hands: beat.hands.filter(({ side }) => free.includes(side)),
    })),
  });
  return {
    clock: whole.clock,
    operations: [
      ...others.operations,
      ...leads.flatMap((lead) => led(phrase, lead)),
    ],
  };
}

/** Companion types of {@link ledPhrase}. */
export namespace ledPhrase {
  /** A place of a soft thing that a hand holds. */
  export interface ISoftHold {
    /** The cloth or the cord. */
    readonly prop: string;

    /** The particle that is held, in the thing's own row-major order. */
    readonly particle: number;
  }

  /** One hand on one place of a soft thing from a beat to a later one. */
  export interface ILead extends ISoftHold {
    readonly side: AutoMovieHumanSide;

    /** The beat at which the fingers close, and the last one at which they still hold. */
    readonly from: string;
    readonly to: string;
  }
}

/** Metres between the skin and what closed fingers hold beside it. An authored choice. */
const FINGERS: number = 0.02;

/** The arm that comes to the thing, leads it and goes on without it. */
function led(
  { beats, stays, back = "end" }: IHandPhrase,
  lead: ledPhrase.ILead,
): readonly Operand[] {
  const { side, prop, particle } = lead;
  const at = (name: string): number => beats.findIndex(
    (beat) => beat.name === name,
  );
  const [first, last] = [at(lead.from), at(lead.to)];
  /** The instant the hands leave a beat, which opens the way to the next one. */
  const leave = (index: number): string => {
    const { name, hold } = beats[index]!;
    if (hold === undefined) return name;
    return stays !== undefined && index === beats.length - 1
      ? "end"
      : `${name}Leave`;
  };
  const uses: readonly IUse[] = beats.flatMap(({ hands }, index) =>
    hands.filter((hand) => hand.side === side).map((hand) => ({ index, hand })),
  );
  const [before, held, after] = [
    uses.filter(({ index }) => index < first),
    uses.filter(({ index }) => index >= first && index <= last),
    uses.filter(({ index }) => index > last),
  ];
  const home = stays === undefined ? { back } : {};
  const opening = (index: number) => index === 0
    ? {}
    : { start: leave(index - 1) };
  // The place stays at each beat until the hand leaves for the next one.
  const [closing, ...ways] = spans(held, last + 1).flatMap(
    ({ hand, start, end }) => {
      const to = placed(hand);
      return [
        { time: start, to },
        ...(end === start ? [] : [{ time: end, to }]),
      ];
    },
  );
  return [
    ...(before.length === 0 ? [] : bare(before, first, opening(before[0]!.index))),
    materialGrip({
      side,
      prop,
      particle,
      ...opening(first),
      stages: [closing!, ...ways],
      release: leave(last),
      ...(after.length === 0 ? home : {}),
    }),
    ...(after.length === 0 ? [] : bare(after, beats.length, { start: leave(last), ...home })),
  ];

  /** Some of the hand's beats, each until the hand leaves for its next one or for the beat `until`. */
  function spans(row: readonly IUse[], until: number) {
    return row.map(({ index, hand }, i) => ({
      hand,
      start: beats[index]!.name,
      end: leave((row[i + 1]?.index ?? until) - 1),
    }));
  }

  /** The hand by itself over some of its beats. */
  function bare(
    row: readonly IUse[],
    until: number,
    window: { readonly start?: string; readonly back?: string },
  ): readonly Operand[] {
    const shown = spans(row, until);
    const keys = shown.flatMap(({ hand, start, end }) => {
      if (hand.fingers === undefined) return [];
      const digits = handDigits(side, hand.fingers);
      return [start, ...(end === start ? [] : [end])].map((time) => ({
        time,
        digits,
        stop: true as const,
      }));
    });
    return [
      AutoMovieMotionHumanReach.arm<string>({
        side,
        ...window,
        stages: shown.map(({ hand, start, end }) => ({
          type: "goal",
          start,
          ...(end === start ? {} : { end }),
          goal: goalOf(hand),
          ...(hand.touch === undefined ? {} : { touch: true }),
        })),
      }),
      ...(keys.length === 0 ? [] : [AutoMovieMotionHumanHand.sequence<string>({ side, ...window, keys })]),
    ];
  }
}

function goalOf(hand: IHandPhrase.IHand): IAutoMovieMotionHumanEffectorGoal {
  const { side, surface = "palm", at, touch } = hand;
  return {
    effector: { type: "hand", side, surface },
    target: "type" in at ? at : handPlace(side, at, surface),
    align: touch === undefined ? "frame" : "contact",
  };
}

/** Where the held place goes: as far off the skin as the fingers are thick where the beat touches it. */
function placed(
  { side, at, touch }: IHandPhrase.IHand,
): IAutoMovieMotionFrameTarget {
  const target = "type" in at ? at : handPlace(side, at, "grip");
  return touch === undefined
    ? target
    : {
        type: "offset",
        of: target,
        transform: {
          position: { x: 0, y: FINGERS, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      };
}

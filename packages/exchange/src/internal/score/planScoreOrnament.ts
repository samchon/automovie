import type { IAutoMovieScore } from "@automovie/interface";

import { finiteNumber } from "../musicxml/finiteNumber";

/**
 * State the notes of an ornament as shares of the written note and distances from it.
 *
 * The attributes of the mark decide, and what they leave out follows the defaults of the
 * format. A mordent has the line and turns to the lower note, an inverted one to the
 * upper note. A delayed turn holds the written note for its first half. A schleifer
 * slides up to it from two steps below.
 *
 * @returns Start of each note from 0 to 1 and its semitones above the written note, or
 *   null for a mark whose notes are not known.
 * @reference [MusicXML 4.0, `trill-sound`](https://www.w3.org/2021/06/musicxml40/listings/musicxml.xsd/): the attributes and their defaults
 */
export function planScoreOrnament(
  { type, attributes }: IAutoMovieScore.IMark,
): { at: number; offset: number }[] | null {
  const kind: IKind | undefined = Object.hasOwn(KINDS, type)
    ? KINDS[type]
    : undefined;
  if (kind === undefined) return null;
  const stated = (name: string): number | null =>
    finiteNumber(attributes[name] ?? "");
  const start: string = attributes["start-note"] ?? kind.start;
  const cycle: readonly number[] = kind.cycles[
    start === "main" || start === "below" ? start : "upper"
  ];
  const long: boolean = attributes.long === "yes" && kind.beats !== null;
  const count: number = kind.beats === null
    ? cycle.length
    : Math.max(
        2,
        Math.round(stated("beats") ?? kind.beats + (long ? 2 : 0)),
      );
  const step: number = STEPS[attributes["trill-step"] ?? "whole"] ?? 2;

  let second: number = (stated("second-beat") ?? kind.second) / 100;
  // A longer mordent repeats its notes at the pace of a plain one.
  let last: number = (stated("last-beat") ??
    kind.last + (long ? 2 * (kind.last - kind.second) : 0)) / 100;
  if (!(second > 0 && last < 1 && (count === 2 || second < last))) {
    second = 1 / count;
    last = 1 - second;
  }
  const notes: { at: number; offset: number }[] = [];
  for (let i: number = 0; i < count; ++i) {
    const share: number = count > 2 ? (i - 1) / (count - 2) : 0;
    const passed: number = attributes.accelerate === "yes"
      ? share * (2 - share)
      : share;
    notes.push({
      at: i === 0 ? 0 : second + (last - second) * passed,
      offset: cycle[i % cycle.length]! * step,
    });
  }
  const turn: number | undefined = STEPS[attributes["two-note-turn"] ?? "none"];
  if (turn !== undefined) {
    const from: number = notes.at(-1)!.at;
    notes.push(
      { at: from + (1 - from) / 3, offset: -turn },
      { at: from + (2 * (1 - from)) / 3, offset: 0 },
    );
  }
  return type.startsWith("delayed-")
    ? [
        { at: 0, offset: 0 },
        ...notes.map(({ at, offset }) => ({ at: (1 + at) / 2, offset })),
      ]
    : notes;
}

/** How one kind of ornament sounds where its mark states nothing. */
interface IKind {
  /** Steps above the written note in order, repeated, by the note that it starts on. */
  cycles: Readonly<Record<"upper" | "main" | "below", readonly number[]>>;
  start: "upper" | "main" | "below";

  /** Notes that sound, or null for one whose cycle sounds once. */
  beats: number | null;

  /** Percent of the written note at which the second and the last note start. */
  second: number;
  last: number;
}

/** Semitones of a step to the next note. */
const STEPS: Readonly<Record<string, number>> = { whole: 2, half: 1, unison: 0 };

const TRILL: IKind = {
  cycles: { upper: [1, 0], main: [0, 1], below: [-1, 0, 1, 0] },
  start: "upper",
  beats: 4,
  second: 25,
  last: 75,
};
const TURN: IKind = {
  cycles: { upper: [1, 0, -1, 0], main: [0, 1, 0, -1, 0], below: [-1, 0, 1, 0] },
  start: "upper",
  beats: null,
  second: 25,
  last: 75,
};
const INVERTED_TURN: IKind = {
  ...TURN,
  cycles: { ...TURN.cycles, main: [0, -1, 0, 1, 0] },
  start: "below",
};
const MORDENT: IKind = {
  cycles: { upper: [1, 0, -1, 0], main: [0, -1], below: [-1, 0] },
  start: "main",
  beats: 3,
  second: 12,
  last: 24,
};
const INVERTED_MORDENT: IKind = {
  ...MORDENT,
  cycles: { upper: [1, 0], main: [0, 1], below: [-1, 0, 1, 0] },
};
const SLIDE: readonly number[] = [-2, -1, 0];

const KINDS: Readonly<Record<string, IKind>> = {
  "trill-mark": TRILL,
  shake: TRILL,
  "wavy-line": TRILL,
  turn: TURN,
  "delayed-turn": TURN,
  "vertical-turn": TURN,
  haydn: TURN,
  "inverted-turn": INVERTED_TURN,
  "delayed-inverted-turn": INVERTED_TURN,
  "inverted-vertical-turn": INVERTED_TURN,
  mordent: MORDENT,
  "inverted-mordent": INVERTED_MORDENT,
  schleifer: {
    ...MORDENT,
    cycles: { upper: SLIDE, main: SLIDE, below: SLIDE },
    beats: null,
  },
};

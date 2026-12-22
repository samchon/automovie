import type { AutoMovieHumanSide } from "@automovie/interface";

/** What the four limbs of a drummer play in one bar. */
export interface IDrumGroove {
  /** Even parts of a beat the strokes are counted in. */
  readonly parts: number;

  /** Beats of a bar. */
  readonly meter: number;

  /** The strokes of the sticks, by the part of the bar, at least two parts apart for one hand. */
  readonly sticks: readonly {
    readonly hand: AutoMovieHumanSide;
    readonly on: DrumSurface;
    readonly at: readonly number[];
  }[];

  /** The parts of the bar the bass drum is kicked on. */
  readonly kick: readonly number[];

  /** The parts of the bar the hi-hat is closed on by the foot; it stays closed when empty. */
  readonly hiHat: readonly number[];
}

/** A surface of the kit a stick lands on. */
export type DrumSurface = "snare" | "tomHigh" | "tomFloor" | "hiHat" | "rideCymbal" | "crashCymbal";

/** Bars of common grooves. A right hand on the hi-hat crosses over the left one on the snare. */
export const DRUM_GROOVES = {
  /** Eighths on the hi-hat, the snare on two and four, the kick on one, on three and just after it. */
  rockBeat: {
    parts: 4, meter: 4,
    sticks: [
      { hand: "right", on: "hiHat", at: [0, 2, 4, 6, 8, 10, 12, 14] },
      { hand: "left", on: "snare", at: [4, 12] },
    ],
    kick: [0, 8, 10], hiHat: [],
  },

  /** The ride's swung pattern, the hi-hat's foot on two and four, the kick felt on every beat. */
  jazzSwing: {
    parts: 6, meter: 4,
    sticks: [
      { hand: "right", on: "rideCymbal", at: [0, 6, 10, 12, 18, 22] },
      { hand: "left", on: "snare", at: [10] },
    ],
    kick: [0, 6, 12, 18], hiHat: [6, 18],
  },

  /** The kick on every beat and the hi-hat open between them. */
  disco: {
    parts: 4, meter: 4,
    sticks: [
      { hand: "right", on: "hiHat", at: [0, 2, 4, 6, 8, 10, 12, 14] },
      { hand: "left", on: "snare", at: [4, 12] },
    ],
    kick: [0, 4, 8, 12], hiHat: [0, 4, 8, 12],
  },

  /** Alternating sixteenths down the drums, one beat on each. */
  tomFill: {
    parts: 8, meter: 4,
    sticks: [
      { hand: "right", on: "snare", at: [0, 4] },
      { hand: "left", on: "snare", at: [2, 6] },
      { hand: "right", on: "tomHigh", at: [8, 12] },
      { hand: "left", on: "tomHigh", at: [10, 14] },
      { hand: "right", on: "tomFloor", at: [16, 20, 24, 28] },
      { hand: "left", on: "tomFloor", at: [18, 22, 26, 30] },
    ],
    kick: [0, 8, 16, 24], hiHat: [],
  },
} as const satisfies Readonly<Record<string, IDrumGroove>>;

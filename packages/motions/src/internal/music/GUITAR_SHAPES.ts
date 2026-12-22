import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/** One finger of a chord. */
export interface IGuitarStop {
  readonly digit: IAutoMovieMotionHumanHand.DigitSurface;

  /** The string, 1 for the highest. */
  readonly string: number;

  /** Frets above the fret of the chord. */
  readonly above: number;
}

/**
 * The fingers of the chord shapes a guitarist slides along the neck, each named by
 * its place above the chord's own fret.
 */
export const GUITAR_SHAPES = {
  /** The open E major shape, two frets above the nut or a capo. */
  open: [
    { digit: "indexTip", string: 3, above: 1 },
    { digit: "middleTip", string: 5, above: 2 },
    { digit: "ringTip", string: 4, above: 2 },
  ],

  /** The same shape behind the index laid over the outer strings. */
  barre: [
    { digit: "indexTip", string: 6, above: 0 },
    { digit: "indexPad", string: 1, above: 0 },
    { digit: "middleTip", string: 3, above: 1 },
    { digit: "ringTip", string: 5, above: 2 },
    { digit: "littleTip", string: 4, above: 2 },
  ],

  /** Root, fifth and octave on the three lowest strings. */
  power: [
    { digit: "indexTip", string: 6, above: 0 },
    { digit: "ringTip", string: 5, above: 2 },
    { digit: "littleTip", string: 4, above: 2 },
  ],
} as const satisfies Readonly<Record<string, readonly IGuitarStop[]>>;

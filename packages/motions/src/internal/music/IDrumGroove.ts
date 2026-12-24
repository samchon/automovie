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

    /** The site of the kit it strikes. */
    readonly on: string;
    readonly at: readonly number[];
  }[];

  /** The parts of the bar the bass drum is kicked on. */
  readonly kick: readonly number[];

  /** The parts of the bar the hi-hat is closed on by the foot; it stays closed when empty. */
  readonly hiHat: readonly number[];
}

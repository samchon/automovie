import type { IAutoMovieMotionHumanCrossing } from "./IAutoMovieMotionHumanCrossing";

/** An airborne crossing from one fixed top surface to another. */
export interface IAutoMovieMotionHumanCrossingGap {
  /** Discriminant: a gap between two decks. */
  kind: "gap";

  /** The surface both feet bear on at entry. */
  from: IAutoMovieMotionHumanCrossing.ISurface;

  /** The surface to land on. */
  to: IAutoMovieMotionHumanCrossing.ISurface;

  /** Apex above take-off, metres; the jump's default when absent. */
  apex?: IAutoMovieMotionHumanCrossing.ApexMetres;
}

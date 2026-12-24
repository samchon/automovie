import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanTetherDriven } from "./IAutoMovieMotionHumanTetherDriven";
import type { IAutoMovieMotionHumanTetherFree } from "./IAutoMovieMotionHumanTetherFree";

/**
 * A line from one of a prop's points to another prop's point: a fishing line
 * from a rod's tip to its lure, a leash, a tow line. It is declared on the prop
 * it runs from. Its length is free (a fixed length of line out) or driven by an
 * articulation's travel (line paid in by a reel's crank turns). A line shorter
 * than the distance between its ends pulls the far prop toward the near one
 * along the line while no hand holds the far prop; a slack line hangs as a
 * catenary.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTether {
  /** The line's id on its prop. */
  id: string;

  /** The declaring prop's point the line runs from. */
  from: string;

  /** The far prop and its point the line runs to. */
  to: IAutoMovieMotionHumanTether.IEnd;

  /** How much line is out. */
  length: IAutoMovieMotionHumanTether.ILength;
}

/** Companion types of {@link IAutoMovieMotionHumanTether}. */
export namespace IAutoMovieMotionHumanTether {
  /** A prop's named point. */
  export interface IEnd {
    /** The prop's subject. */
    prop: string;

    /** Its affordance id. */
    point: string;
  }

  /** A fixed or a driven length. */
  export type ILength =
    | IAutoMovieMotionHumanTetherFree
    | IAutoMovieMotionHumanTetherDriven;

  /** The line as it lies at a second. */
  export interface ISpan {
    /** The near end, world metres. */
    from: IAutoMovieVector3;

    /** The far end, world metres. */
    to: IAutoMovieVector3;

    /** The line out, metres. */
    length: number;

    /** Whether the line runs straight between its ends. */
    taut: boolean;

    /**
     * Points along the line from the near end to the far end, world metres: the
     * two ends when taut, a catenary when slack.
     */
    points: IAutoMovieVector3[];
  }
}

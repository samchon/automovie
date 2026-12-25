import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/** Bodies whose common mass moves as one over some phases that follow each other. */
export interface IMassGroup {
  /** Number of the body that the others go along with. */
  readonly body: number;

  /**
   * Whether the movement of the mass places the root of `body`. Otherwise its way is known,
   * and only how several bearers share its weight is asked.
   */
  readonly isLed: boolean;

  /**
   * Whether a later step moves the mass. Its way is then the one before its solve, which tells
   * this step only what lies on the bodies that it moves.
   */
  readonly isAhead: boolean;

  /** The last second that is finished now. The phases behind it a later step finds again. */
  readonly until: number;

  /** What acts in each phase, in order of time and without a gap. One of them ends at `until`. */
  readonly phases: readonly IMassGroup.IPhase[];
}
export namespace IMassGroup {
  /** One phase of a group. */
  export interface IPhase {
    /** Number of the phase. */
    readonly phase: number;

    /** Its seconds, as far as they are asked. */
    readonly interval: IAutoMovieMotionInterval;

    /** Numbers of the bodies, rising. */
    readonly bodies: readonly number[];

    /** What bears them. */
    readonly contacts: readonly AutoMovieKinematicsMassMovement.IContact[];

    /** Things on known ways whose whole weight they bear. */
    readonly burdens: readonly IBurden[];
  }

  /** A thing on a known way that hangs on one group. */
  export interface IBurden {
    /** Number of the relation by which it does. */
    readonly relation: number;

    /** Numbers of the thing and of what lies on it. */
    readonly bodies: readonly number[];
  }

  /** A relation that passes an unknown force between two groups. */
  export interface IHold {
    /** Number of the relation. */
    readonly relation: number;

    /** Numbers of both groups in their list. */
    readonly a: number;
    readonly b: number;

    /** Its seconds in which both groups have phases. */
    readonly interval: IAutoMovieMotionInterval;
  }
}

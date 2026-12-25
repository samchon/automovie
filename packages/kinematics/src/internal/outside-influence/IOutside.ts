import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/** What pushes bodies from outside other than weight and contacts, over all seconds that are known. */
export interface IOutside {
  /** Numbers of the bodies whose influences were measured. One without a force in `influences` has none. */
  readonly bodies: readonly number[];

  /** What the declared influences do to these bodies along their movement. */
  readonly influences: IOutside.IActing;

  /** What loose things do to the bodies that lead or meet them, by the name of the run that found it. */
  readonly loads: readonly IOutside.ILoad[];
}
export namespace IOutside {
  /** Forces over time and pushes at single seconds. */
  export interface IActing {
    /** The forces, each over its own seconds and nothing outside of them. */
    readonly forces: readonly IForce[];

    /** The pushes. */
    readonly pushes: readonly IPush[];
  }

  /** A force on one body. */
  export interface IForce extends AutoMovieKinematicsMassMovement.IApplied {
    /** Number of the body. */
    readonly body: number;
  }

  /** A push on one body at one second. */
  export interface IPush extends AutoMovieKinematicsMassMovement.IPush {
    /** Number of the body. */
    readonly body: number;

    /** The second. */
    readonly second: number;
  }

  /** What one run gives back. Its impacts lie in the forces, spread over the frame of each. */
  export interface ILoad {
    /** Name of the run by `runName`. */
    readonly of: string;

    /** The forces. */
    readonly forces: readonly IForce[];
  }
}

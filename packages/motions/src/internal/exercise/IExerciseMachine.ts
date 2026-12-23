import type { AutoMovieHumanSide } from "@automovie/interface";

/** The part of a machine that takes part in a set: its handles and the joints that move. */
export interface IExerciseMachine {
  /** The machine's subject. */
  readonly on: string;

  /** The handle each hand takes over `enter` and leaves over `release`; none when absent. */
  readonly hands?: Readonly<Record<AutoMovieHumanSide, string>>;

  /** The joints a repetition moves. */
  readonly travels: readonly IExerciseMachine.ITravel[];
}

/** Companion types of {@link IExerciseMachine}. */
export namespace IExerciseMachine {
  /**
   * The way of one joint in a repetition, in metres of a slide or degrees of a hinge from
   * where it stands as the set begins.
   */
  export interface ITravel {
    /** The joint's name on the machine, such as `draw`. */
    readonly joint: string;

    /** Where it stands as a repetition starts, reached over `enter`; it has not moved when absent. */
    readonly start?: number;

    /** Where it stands at the effort. */
    readonly effort: number;
  }
}

import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IExerciseMove } from "./IExerciseMove";

/**
 * A drill or a held stretch between the stand and one effort, stated for any body and for
 * the right side.
 */
export interface IDrillMove extends Pick<IExerciseMove, "effort" | "bears"> {
  /** The place of each hand that the effort puts somewhere; its shape alone places them when absent. */
  readonly hands?: Pick<IExerciseMove.IHands, "effort">;

  /** The working leg is off the floor in the effort; both feet stay down when absent. */
  readonly lifts?: true;

  /**
   * The site of the performer's own body on which the raised sole stands in the effort, for
   * a working side; the leg hangs free when absent. It needs `lifts`.
   */
  readonly sole?: (working: AutoMovieHumanSide) => string;

  /** The names of a repetition's instants; `reach`, `held`, `withdraw` and `stood` when absent. */
  readonly instants?: IDrillMove.IInstants;
}

export namespace IDrillMove {
  /** The names of one repetition's instants, before the number of the repetition. */
  export interface IInstants {
    /** The stand is left. */
    readonly leave: string;

    /** The effort is reached. */
    readonly effort: string;

    /** The effort is left. */
    readonly turn: string;

    /** The stand is reached again. */
    readonly home: string;
  }
}

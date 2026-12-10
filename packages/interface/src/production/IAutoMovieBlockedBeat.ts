import type { IAutoMovieBlocking } from "../authoring/IAutoMovieBlocking";
import type { IAutoMovieBeatEndState } from "../harness/IAutoMovieBeatEndState";
import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieValidation } from "../validation/IAutoMovieValidation";

/** A beat plan coherent with the script, staged world and timeline. */
export type IAutoMovieBlockedBeat = IAutoMovieValidation<
  IAutoMovieBlockedBeat.IData,
  IAutoMovieConstraintError
>;

export namespace IAutoMovieBlockedBeat {
  /** Validated inputs ready for performance. */
  export interface IData {
    /** The authored blocking plan. */
    blocking: IAutoMovieBlocking;

    /** Prior beat state used to resume the actors, or null for a first beat. */
    previous: IAutoMovieBeatEndState | null;
  }
}

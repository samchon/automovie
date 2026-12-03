import type { IAutoMovieBeatEndFootPlant } from "../harness/IAutoMovieBeatEndFootPlant";
import type { IAutoMoviePerformedShotFailure } from "./IAutoMoviePerformedShotFailure";
import type { IAutoMoviePerformedShotSuccess } from "./IAutoMoviePerformedShotSuccess";

/**
 * What `performShot` returns: the assembled {@link IAutoMovieShot} with the
 * dense motion clips the synthesizer produced for it, or every violation that
 * stopped the performance at its first failing gate group.
 *
 * The clips travel beside the shot because the shot references them by id and
 * the host registers them in whatever clip store it keeps.
 */
export type IAutoMoviePerformedShot =
  | IAutoMoviePerformedShotSuccess
  | IAutoMoviePerformedShotFailure;

/** Data and callback contracts shared by the PerformedShot operations. */
export namespace IAutoMoviePerformedShot {
  /** The `plants` of `ISuccess`. */
  export interface ISuccessPlant {
    /** Scene node owning these plant runs. */
    node: string;

    /** This shot's stance runs, carried into the next beat's opening. */
    plants: IAutoMovieBeatEndFootPlant[];
  }
}

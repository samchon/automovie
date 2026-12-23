import type { IAutoMovieStagingBodyStart } from "../IAutoMovieStagingBodyStart";
import type { AutoMovieResolvedNumbers } from "./AutoMovieResolvedNumbers";
import type { IAutoMovieResolvedRig } from "./IAutoMovieResolvedRig";

/** One body of a staging with its admitted rig. */
export interface IAutoMovieResolvedBody {
  /** Id in the staging. */
  readonly id: string;

  /** Its rig. */
  readonly rig: IAutoMovieResolvedRig;

  /** Whether its root stays where it is unless a statement moves it. */
  readonly fixed: boolean;

  /**
   * How it begins, with plain numbers. `null` when a statement places it from
   * its first moment on.
   */
  readonly start: AutoMovieResolvedNumbers<IAutoMovieStagingBodyStart> | null;

  /** Number of the moment at which it begins to exist. */
  readonly from: number;

  /** Number of the moment at which it ceases to exist. */
  readonly to: number;
}

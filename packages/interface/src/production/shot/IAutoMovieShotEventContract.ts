import type { IAutoMovieEventSound } from "../delivery/IAutoMovieEventSound";
import type { IAutoMovieShotPredicate } from "./IAutoMovieShotPredicate";

/**
 * A semantic event the shot source must realize once inside an inclusive
 * shot-local window.
 */
export interface IAutoMovieShotEventContract {
  /** Stable event id. */
  id: string;

  /** Event family. */
  kind: "contact" | "arrival" | "break" | "reveal" | "transition";

  /** Inclusive finite event window inside the owning shot's duration. */
  window: IAutoMovieShotEventContract.IWindow;

  /**
   * Non-empty unique actor, formation or object ids involved.
   *
   * @minItems 1
   */
  subjects: string[];

  /**
   * Non-empty machine-checkable facts required at the realized event time.
   *
   * @minItems 1
   */
  predicates: IAutoMovieShotPredicate[];

  /** How the event sounds. Omitted: a `contact` sounds from its materials, any other event is silent. */
  sound?: IAutoMovieEventSound;
}

/** Named shapes of `IAutoMovieShotEventContract`. */
export namespace IAutoMovieShotEventContract {
  /** The `window` of `IAutoMovieShotEventContract`. */
  export interface IWindow {
    /** Earliest valid shot-local time in seconds, inclusive. */
    from: number;

    /** Latest valid shot-local time in seconds, inclusive. */
    to: number;
  }
}

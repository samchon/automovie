import type { IAutoMoviePose } from "../pose/IAutoMoviePose";
import type { IAutoMovieSkeleton } from "../skeleton/IAutoMovieSkeleton";
import type { IAutoMovieViolationAppendRotationSink } from "./IAutoMovieViolationAppendRotationSink";
import type { IAutoMovieViolationCollector } from "./IAutoMovieViolationCollector";

/** Inputs of pose admission, with an optional violation sink. */
export namespace IAutoMovieValidatePose {
  /**
   * Admit skeleton identity, optional root transform, duplicate/undeclared
   * joint bones and the ranges the rig states. A turned joint without one is
   * free and named in a warning.
   *
   * A supplied sink is advanced and returned unchanged. Omission creates a full
   * collector; a narrower supplied sink is required because it is returned.
   */
  export interface IInjectedProps<
    Sink extends IAutoMovieViolationAppendRotationSink =
      IAutoMovieViolationCollector,
  > extends IInput {
    /** Borrowed sink, advanced and returned unchanged. */
    collector: Sink;
  }

  /** Inputs for pose admission with an optional violation sink. */
  export interface IProps<
    Sink extends IAutoMovieViolationAppendRotationSink =
      IAutoMovieViolationCollector,
  > extends IInput {
    /**
     * Borrowed sink, advanced and returned unchanged; omitted, a fresh full
     * collector.
     */
    collector?: Sink;
  }

  /** The pose to admit, its rig and the diagnostic address it reports under. */
  export interface IInput {
    /**
     * Borrowed pose; null joint angles mean rest and invalid angles are
     * reported without clamping.
     */
    pose: IAutoMoviePose;

    /** Current rig for bone identity and the ranges of its bones, degrees. */
    skeleton: IAutoMovieSkeleton;

    /** Base diagnostic address, defaulting to $input. */
    path?: string;
  }
}

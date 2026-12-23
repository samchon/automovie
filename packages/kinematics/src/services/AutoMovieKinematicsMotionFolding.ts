import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionDemand } from "./AutoMovieKinematicsMotionDemand";

/** Take out of a movement what playback need not compute. */
export namespace AutoMovieKinematicsMotionFolding {
  /** What is asked. */
  export interface IProps {
    /** The movement of every body. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Corrections that lie on it. Those of one body never overlap. */
    readonly corrections: readonly IAutoMovieResolvedPieces[];

    /** What is read of it, or `null` for everything. */
    readonly demand: AutoMovieKinematicsMotionDemand.IDemand | null;

    /** Greatest change of a frame that folding may cause. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /**
   * Add the corrections and write the movement with the fewest numbers.
   *
   * The sum of two cubics is a cubic between common knots, so each coordinate has
   * one curve afterwards and a correction costs nothing at playback. A curve that
   * does not move becomes a value. Neighbouring pieces that are one cubic are
   * joined. Curves of one body with the same knots share them, and one that
   * comes again keeps one pass with its count and its rise.
   *
   * What is played does not change by more than the tolerance, and it changes
   * nothing at all where only equal numbers are joined. The cost grows with the
   * pieces.
   */
  export function fold(props: IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
    // @todo Add corrections on common knots, turn curves without movement into
    // values, join pieces that are one cubic and keep one pass of what repeats.
    // Playback then evaluates only what differs.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMotionFolding.fold", props);
  }
}

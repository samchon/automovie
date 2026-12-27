import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { IReplay } from "../internal/span-recalling/IReplay";
import { foldMotion } from "../internal/least-work/foldMotion";
import type { AutoMovieKinematicsMotionDemand } from "./AutoMovieKinematicsMotionDemand";

/** Take out of a movement what playback need not compute. */
export namespace AutoMovieKinematicsMotionFolding {
  /** What is asked. */
  export interface IProps {
    /** Comparisons already made on the same cubics in the preceding edition. */
    readonly replay?: IReplay;

    /** The movement of every body. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Corrections that lie on it. Those of one body that overlap move unlike joints. */
    readonly corrections: readonly IAutoMovieResolvedPieces[];

    /** What is read of it, or `null` for everything. */
    readonly demand: AutoMovieKinematicsMotionDemand.IDemand | null;

    /**
     * Whether nobody cuts these curves or adds to them any more. Equal passes are then
     * stored once. Absent, every pass stays written out.
     */
    readonly last?: boolean;

    /** Greatest change of a frame that folding may cause. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /**
   * Add the corrections and write the movement with the fewest numbers.
   *
   * The sum of two cubics is a cubic between common knots, so each coordinate has
   * one curve afterwards and a correction costs nothing at playback. A curve that
   * does not move becomes a value. Neighbouring pieces that are one cubic are
   * joined. Curves of one body with the same knots share them. In the last fold a
   * curve that is made of equal passes alone keeps one with its count and its rise. One
   * that also begins or ends otherwise is written out.
   *
   * What the demand names at no time takes no correction. A root keeps the curves that it
   * has, because a body is somewhere at every second. A coordinate loses its curve and
   * keeps the value with which its body begins. What the demand names at some time keeps
   * its curve over the whole time, because a piece that stands costs a player as much as
   * another.
   *
   * What is played does not change by more than the tolerance, and it changes
   * nothing at all where only equal numbers are joined. The cost grows with the
   * pieces.
   */
  export function fold(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
    return foldMotion(props);
  }
}

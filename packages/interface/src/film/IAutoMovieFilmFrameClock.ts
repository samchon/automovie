import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type {
  IAutoMovieProductionFrameBoundaryToGridTick,
  IAutoMovieProductionFrameRate,
} from "../production";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";

/**
 * Exact output clocks. Refuse unsafe integers and inexact decoded boundaries.
 *
 * GStreamer 46ac40e2df22 video-info.c:1580–1603, gstutils.c:615–720
 * and tests/check/gst/gstutils.c:280–310,880–909.
 */
export interface IAutoMovieFilmFrameClock {
  /** Reduce positive integer terms or resolve a numeric frame rate for FFmpeg. */
  rate(
    framesPerSecond: number | readonly [numerator: number, denominator: number],
  ): IAutoMovieResult<IAutoMovieProductionFrameRate, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Exact number of stream ticks in a frame. A fractional tick refuses. */
  ticksPerFrame(
    secondsPerTick: readonly [numerator: number, denominator: number],
    rate: IAutoMovieProductionFrameRate,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Stream tick of a nonnegative frame boundary, including the end. */
  boundary(
    frame: number,
    ticksPerFrame: number,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Decode an exact nonnegative stream boundary. Reject a partial frame. */
  frame(
    tick: number,
    ticksPerFrame: number,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Round once on the destination grid. Nearest sends ties upward. */
  gridTick(
    request: IAutoMovieProductionFrameBoundaryToGridTick.IProps,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Rounded display seconds.
   *
   * Measure elapsed time from originFrame, zero by default. The origin
   * itself maps to zero. An explicit openingSecond replaces its grid
   * instant when measuring later frames from an off-grid cut, subtracting
   * exact rational time before rounding once to binary64. When supplied,
   * openingSecond must equal zero at originFrame zero or lie strictly
   * between the displayed neighbouring frames of originFrame.
   * Preserve frame and rate for identity, ordering,
   * grid conversion and sampling. Distinct frames can round to the same value.
   */
  seconds(
    frame: number,
    rate: IAutoMovieProductionFrameRate,
    originFrame?: number,
    openingSecond?: number,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Count output frames or locate a neighboring frame boundary.
   *
   * Nearest rounds ties upward and is the default. Exact requires a unique
   * frame across both published seconds and frame / (numerator / denominator).
   * Both duration modes require positive input. Exact refuses fractional cuts.
   * Floor and ceiling accept zero and return the boundary at or before
   * or at or after the supplied instant, respectively. Restore a uniquely
   * encoded boundary before rounding. Refuse ambiguity without an epsilon.
   */
  frameCount(
    durationSeconds: number,
    rate: IAutoMovieProductionFrameRate,
    rounding?: "nearest" | "exact" | "floor" | "ceiling",
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
}

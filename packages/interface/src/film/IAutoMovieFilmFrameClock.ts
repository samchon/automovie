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
  /** Decode positive safe-integer terms and return the reduced frame rate. */
  rate(
    framesPerSecond: readonly [numerator: number, denominator: number],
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
   * Preserve frame and rate for identity, ordering,
   * grid conversion and sampling. Distinct frames can round to the same value.
   */
  seconds(
    frame: number,
    rate: IAutoMovieProductionFrameRate,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Encoded count for a positive output duration, nearest with ties upward. */
  frameCount(
    durationSeconds: number,
    rate: IAutoMovieProductionFrameRate,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
}

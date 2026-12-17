import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMoviePlaybackTimeline,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { boundary as boundaryImplementation } from "../../internal/film-shared/boundary";
import { isRatio as isRatioImplementation } from "../../internal/film-shared/isRatio";
import { ticksPerFrame as ticksPerFrameImplementation } from "../../internal/film-shared/ticksPerFrame";
import { preparePlaybackClock } from "../../internal/production-clock/preparePlaybackClock";

/** Exact integer ticks for a constant-rate frame grid on a native clock. */
export namespace AutoMovieCoreFrameClock {
  /**
   * Prepare exact playback frame recognition. Pass a rational rate where
   * available. A positive finite scalar also admits a rational spelling
   * only when both terms are below 2^26 and their quotient exactly equals
   * that scalar. Larger ratios need explicit terms. Invalid rates throw.
   */
  export function preparePlayback(
    rate: number | IAutoMovieProductionFrameRate,
  ): IPlayback {
    return preparePlaybackClock(rate);
  }

  /** A constant output grid shared by editorial playback, rendering and export. */
  export interface IPlayback {
    /**
     * Map an output frame to elapsed playback seconds, with zero at origin.
     * For a bound timeline, supply its original opening second so the result
     * matches global frame sampling followed by subtraction of the authored
     * start. Omit it for an isolated clip on its own frame grid.
     */
    seconds(index: number, origin?: number, opening?: number): number;

    /**
     * Return the unique nonnegative frame that projects exactly to these
     * seconds by either frame / fps or frame * denominator / numerator.
     * Return null for subframes, ambiguous projections or unsafe positions.
     */
    frame(seconds: number): number | null;

    /**
     * Bind a complete hard-cut timeline. Return null for overlaps, gaps,
     * subframes or ambiguous boundaries. Keep those on their continuous clock.
     */
    schedule(timeline: IAutoMoviePlaybackTimeline): ISchedule | null;
  }

  /** Exact frame count with authored hard cuts at their original seconds. */
  export interface ISchedule {
    /**
     * Total number of output frames.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly frames: number;

    /** Sample a frame within the cut. Preserve index / fps away from openings. */
    seconds(index: number): number;
  }

  /**
   * Admit a ratio with two positive safe integer terms. Unreduced ratios keep
   * their original terms. A caller parsing text must admit the integer syntax
   * before converting the terms to numbers.
   *
   * @param value The proposed numerator and denominator pair.
   * @returns Whether both terms can be used as exact integers.
   */
  export function isRatio(
    value: unknown,
  ): value is IAutoMovieDeliveryContentAudit.Ratio {
    return isRatioImplementation(value);
  }

  /**
   * Derive an exact native tick count for one commissioned frame. A frame
   * requiring a fractional tick or exceeding the safe integer range returns
   * null. Both ratios must have positive safe integer terms.
   *
   * @param timeBase Native seconds per tick as numerator over denominator.
   * @param frameRate Commissioned frames per second as numerator over
   *   denominator.
   * @returns The positive safe integer ticks per frame, or null.
   */
  export function ticksPerFrame(
    timeBase: IAutoMovieDeliveryContentAudit.Ratio,
    frameRate: IAutoMovieDeliveryContentAudit.Ratio,
  ): number | null {
    return ticksPerFrameImplementation(timeBase, frameRate);
  }

  /**
   * Locate a zero-based boundary on an exact native frame grid. Negative or
   * unsafe positions, invalid ticks per frame, and overflow return null.
   *
   * @param frame Frame boundary index, with zero at the start of the grid.
   * @param step Native ticks per frame from {@link ticksPerFrame}.
   * @returns The boundary's safe integer tick, or null.
   */
  export function boundary(frame: number, step: number): number | null {
    return boundaryImplementation(frame, step);
  }
}

import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { boundary as boundaryImplementation } from "../../internal/film-shared/boundary";
import { isRatio as isRatioImplementation } from "../../internal/film-shared/isRatio";
import { ticksPerFrame as ticksPerFrameImplementation } from "../../internal/film-shared/ticksPerFrame";

/** Exact integer ticks for a constant-rate frame grid on a native clock. */
export namespace AutoMovieCoreFrameClock {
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

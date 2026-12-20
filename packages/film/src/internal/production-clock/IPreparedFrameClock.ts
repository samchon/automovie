import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

/** Snapshot of an admitted output grid. Null means a nonrepresentable request. */
export interface IPreparedFrameClock {
  readonly rate: IAutoMovieProductionFrameRate;
  /** Zero-based frame boundary to seconds, rounded once to binary64. */
  seconds(frame: number): number | null;
  /** Convert an admitted duration in seconds. Nearest sends ties upward. */
  frames(
    seconds: number,
    rounding: "floor" | "ceiling" | "nearest",
  ): number | null;
  /** Exact decoded ticks per frame. A fractional tick refuses. */
  ticksPerFrame(secondsPerTick: readonly [number, number]): number | null;
}

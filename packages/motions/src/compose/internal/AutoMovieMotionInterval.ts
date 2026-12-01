import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * Progress over a window given by its two seconds, and the readers a clock
 * prepares for a fixed window.
 */
export namespace AutoMovieMotionInterval {
  /*
   * Uniform progress with the clock's original short-window step.
   */
  export function linear(from: number, to: number, seconds: number): number {
    if (to - from < 1e-12) return seconds >= to ? 1 : 0;
    return Math.min(1, Math.max(0, (seconds - from) / (to - from)));
  }

  /*
   * Minimum-jerk progress over a window given by its two seconds.
   * Parameter from: The window's opening second.
   * Parameter to: The window's closing second.
   * Parameter seconds: The second read, on the same clock.
   * Returns: The Flash and Hogan share in [0,1]: zero before the window, one
   * after it.
   */
  export function progress(from: number, to: number, seconds: number): number {
    return AutoMovieEngineMotionSampling.minimumJerkShare(
      linear(from, to, seconds),
    );
  }

  /*
   * Fixed-interval scalar readers with the clock's existing rules.
   */
  export interface IPrepared {
    /*
     * Uniform progress at action-local seconds over this fixed interval.
     */
    linear(seconds: number): number;

    /*
     * Flash and Hogan minimum-jerk progress at action-local seconds.
     */
    progress(seconds: number): number;
  }
}

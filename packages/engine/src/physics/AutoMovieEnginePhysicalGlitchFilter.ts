import { advanceGlitchFilter } from "../internal/glitch-filter/advanceGlitchFilter";
import { glitchFilterTicks } from "../internal/glitch-filter/glitchFilterTicks";
import { setGlitchFilter } from "../internal/glitch-filter/setGlitchFilter";

/**
 * A glitch-filtered boolean, after IHMC's `GlitchFilteredYoBoolean`.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-robotics-toolkit/src/main/java/us/ihmc/robotics/math/filters/GlitchFilteredYoBoolean.java
 */
export namespace AutoMovieEnginePhysicalGlitchFilter {
  // Ported from IHMC Open Robotics Software, tag 201903_Stable (Apache-2.0):
  // ihmc-robotics-toolkit/src/main/java/us/ihmc/robotics/math/filters/
  // GlitchFilteredYoBoolean.java, the constructor's set(false) l.65,
  // set(boolean) l.68-75 and update(boolean) l.77-89; develop moved it, the
  // same, to ihmc-yovariables.

  /**
   * Advance the filter by one update.
   *
   * The value takes the input once it has differed on `window` successive
   * updates, and a change resets the count; a window of zero or one follows
   * at once. The state is plain data, so a checkpoint resumes it exactly.
   *
   * @param input The state, this update's input and the window.
   * @param input The filter's state, this update's input value and the window, a
   *   count of updates.
   * @returns A new state; the input is never written.
   * @returns The state after the update, a new one; the input is never written.
   */
  export function advance(input: IInput): AutoMovieEnginePhysicalGlitchFilter.IState {
    return advanceGlitchFilter(input);
  }

  /** Inputs for one controller update. */
  export interface IInput {
    /** Previous controller state. */
    state: Readonly<AutoMovieEnginePhysicalGlitchFilter.IState>;
    /** The new unfiltered Boolean input. */
    value: boolean;
    /** Required consecutive observations. */
    window: number;
  }

  /** A glitch-filtered boolean. */
  export interface IState {
    /** The filtered value. */
    value: boolean;

    /** How many successive updates the input has differed from the value. */
    count: number;
  }

  /**
   * Set a filter to a value with its count cleared.
   *
   * As the reference's `set(boolean)`; a new filter starts false (l.65).
   *
   * @param value The value, false by default.
   * @returns The new state.
   */
  export function set(value: boolean = false): IState {
    return setGlitchFilter(value);
  }

  /**
   * Convert a reference window into this controller's updates.
   *
   * The window lasts `count × period`; in updates of `dt` it is the nearest
   * whole count, at least one.
   *
   * @param count The reference's window, updates.
   * @param period The reference controller's period, seconds.
   * @param dt This controller's period, seconds.
   * @returns The window, updates.
   */
  export function ticks(count: number, period: number, dt: number): number {
    return glitchFilterTicks(count, period, dt);
  }
}

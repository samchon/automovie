import type { AutoMovieCompilerSide } from "../compiler/AutoMovieCompilerSide";
import type { IAutoMovieError } from "../errors/IAutoMovieError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMoviePartClearance } from "./IAutoMoviePartClearance";
import type { IAutoMoviePartPose } from "./IAutoMoviePartPose";
import type { IAutoMoviePartUndecided } from "./IAutoMoviePartUndecided";
import type { IAutoMoviePartWorld } from "./IAutoMoviePartWorld";

/**
 * Prepared playback handle pinned to one accepted part-model session revision.
 *
 * Samples prepared trajectories within `[0, seconds]` without re-solving, evaluates
 * world poses and moving-clearance bounds on that same snapshot, and retains its
 * snapshot across session edits or close until `close()` is called.
 */
export interface IAutoMoviePartPlay {
  /** Session revision pinned when this playback handle was prepared. */
  readonly revision: number;

  /**
   * Sample the selected body's requested ports and controls at `seconds` on the playback clock.
   *
   * Defaults to `"right"` at interior cuts and uses the sole interior limit at the outer
   * endpoints. Returns a failure for out-of-range times or after `close()`.
   */
  sample(
    seconds: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieResult<IAutoMoviePartPose, IAutoMovieError, IAutoMoviePartPose | null>;

  /**
   * Read the prepared world transform and linear and angular velocities of `body` at `seconds`.
   *
   * Defaults to `"right"` at interior cuts. Returns `null` on unknown body, out-of-range
   * time, or closed handle.
   */
  world(
    body: string,
    seconds: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieResult<IAutoMoviePartWorld, IAutoMovieError, null>;

  /**
   * Certify clearance of the listed bodies against a named opening over `[from, to)`.
   *
   * Returns a conclusive clear or blocked verdict on success, an undecided partial value
   * when bounds cannot settle the gap, or `null` when paths, bodies or mandatory geometry
   * are absent.
   */
  clearance(
    input: IAutoMoviePartPlay.IClearanceInput,
  ): IAutoMovieResult<IAutoMoviePartClearance, IAutoMovieError, IAutoMoviePartUndecided | null>;

  /** Release this playback handle's pinned snapshot and any retained resources. */
  close(): void;
}

export namespace IAutoMoviePartPlay {
  /** Moving-clearance query over one opening path and set of bodies on a half-open interval. */
  export interface IClearanceInput {
    /** Scoped opening path within the staged space. */
    readonly path: readonly string[];

    /** Staging body ids of the traveler and any carried bodies checked together. */
    readonly bodies: readonly string[];

    /** Inclusive start time in seconds on the playback clock. */
    readonly from: number;

    /** Exclusive end time in seconds on the playback clock. */
    readonly to: number;

    /**
     * Minimum required separation in metres across `[from, to)`.
     *
     * @minimum 0
     */
    readonly gap: number;
  }
}

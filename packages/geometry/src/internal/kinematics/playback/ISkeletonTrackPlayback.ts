import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Prepared flat-buffer articulated skeleton track playback evaluator. */
export interface ISkeletonTrackPlayback {
  /** Number of joints across all bound figures. */
  readonly size: number;

  /** True when at least one bound joint carries a constrained lower-DOF manifold. */
  readonly hasConstrained: boolean;

  /** Current pose world positions in metres, `size * 3` floats (`[x, y, z]`). */
  readonly positions: Float64Array;

  /** Current pose world unit quaternions, `size * 4` floats (`[x, y, z, w]`). */
  readonly rotations: Float64Array;

  /** Per-joint flag (`1` if snapped at `t = 0` onto its active manifold, `0` otherwise). */
  readonly snapped: Uint8Array;

  /** Evaluate all joints into `positions` and `rotations` at `(frame, t)` with `0 < t < 1`. */
  pose(frame: number, t: number): void;

  /** Snap constrained joints on exact keyframe `frame` (`t = 0`) for C0 boundary continuity. */
  snap(frame: number): void;

  /**
   * Compute per-joint conservative chord-error padding (metres) and angular
   * turn bounds (radians) across key interval `[frame, frame + 1]`.
   */
  intervalBounds(
    frame: number,
    padding: Float64Array,
    turns: Float64Array,
  ): number;

  /** Visit world points with conservative chord-error padding across every key interval. */
  sweep(
    visit: (point: Readonly<IAutoMovieVector3>, padding: number) => void,
    attachments?: (
      frame: number,
      visit: (point: Readonly<IAutoMovieVector3>, padding: number) => void,
      padding: Float64Array,
      angle: (index: number) => number,
      sample: (
        frame: number,
        index: number,
        t: number,
      ) => IAutoMovieRigidTransform,
    ) => void,
  ): void;
}

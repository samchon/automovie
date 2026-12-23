import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** Joint hierarchy and optional locked-axis manifold inputs for track playback. */
export interface IPlaybackJointSpec {
  /** Parent joint index in the same track, or `-1` for a root joint. */
  readonly parent: number;

  /**
   * Intervals in film seconds in which this joint stays in one place, when the
   * track supplies a clock.
   */
  readonly plants?: readonly {
    readonly start: number;
    readonly end: number;
    /**
     * Packed entry in whose frame it stays, counted as `parent` is, such as the
     * deck of a ship or the back of a horse. An entry after the last joint is a
     * rigid one that moves on a line and turns along the shorter arc. The stored
     * numbers are whole units then. Omit for the world.
     */
    readonly carrier?: number;
  }[];

  /** Clinical joint axes; defaults to `DEFAULT_JOINT_AXES` when constrained. */
  readonly axes?: IAutoMovieJointAxes;

  /** Joint ROM constraint; locked (`null` or zero-width) axes define a lower-DOF manifold. */
  readonly constraint?: IAutoMovieJointConstraint | null;

  /** Optional parent-local rest rotation; defaults to identity. */
  readonly restRotation?: IAutoMovieQuaternion;

  /** True when stored bone rotations live in Human's X/Z-reflected display frame. */
  readonly reflected?: boolean;
}

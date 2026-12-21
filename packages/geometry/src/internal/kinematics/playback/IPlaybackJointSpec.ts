import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** Joint hierarchy and optional locked-axis manifold inputs for track playback. */
export interface IPlaybackJointSpec {
  /** Parent joint index in the same track, or `-1` for a root joint. */
  readonly parent: number;

  /** World-fixed plant intervals in film seconds, when the track supplies a clock. */
  readonly plants?: readonly { readonly start: number; readonly end: number }[];

  /** Clinical joint axes; defaults to `DEFAULT_JOINT_AXES` when constrained. */
  readonly axes?: IAutoMovieJointAxes;

  /** Joint ROM constraint; locked (`null` or zero-width) axes define a lower-DOF manifold. */
  readonly constraint?: IAutoMovieJointConstraint | null;

  /** Optional parent-local rest rotation; defaults to identity. */
  readonly restRotation?: IAutoMovieQuaternion;

  /** True when stored bone rotations live in Human's X/Z-reflected display frame. */
  readonly reflected?: boolean;
}

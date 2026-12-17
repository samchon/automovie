import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The posture one support key asks for, read on the performer. */
export interface ISupportKeyPosture {
  /** The posture the fit stays nearest. */
  posture: IAutoMovieMotionHumanPosture;

  /** The joints the key itself states, in any of their angles. */
  stated: ReadonlySet<AutoMovieHumanoidBone>;

  /** The bone that keeps its upright attitude; none when absent. */
  upright?: AutoMovieHumanoidBone;

  /** The largest share of its own range an unstated angle takes; whole when absent. */
  within?: number;

  /** Whether it is the authored posture's reflection. */
  mirrored: boolean;
}

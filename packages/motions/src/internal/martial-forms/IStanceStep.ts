import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

/** A stance stepped into by one foot, held, and stepped out of again. */
export interface IStanceStep {
  /** The foot that steps. */
  lead: AutoMovieHumanSide;

  /** Its place to the left of the standing foot; its entered line when absent. */
  x?: IAutoMovieMotionFrameTargetProportional.IDistance;

  /** Its place ahead of the standing foot; level with its entry when absent. */
  z?: IAutoMovieMotionFrameTargetProportional.IDistance;

  /** How high the step clears the floor, a share of stature. */
  lift: number;

  /** How deep the hips stand in the stance; as deep as the feet need when absent. */
  depth?: IAutoMovieMotionHumanTrunk.Depth;

  /** The shifts of the hips between `ready` and `relax`. */
  weight?: readonly IAutoMovieMotionHumanBase.IWeight<string>[];
}

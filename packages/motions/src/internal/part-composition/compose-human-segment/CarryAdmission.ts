import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * Refuse a carried arm whose hand a fitted pose leaves off its carried place.
 */
export type CarryAdmission = (
  side: AutoMovieHumanSide,
  carry: Pick<IAutoMovieMotionHumanSegment.ICarry, "frame" | "position">,
  pose: IAutoMoviePose,
) => void;

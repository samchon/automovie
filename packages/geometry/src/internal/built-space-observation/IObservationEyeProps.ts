import type {
  IAutoMovieBuiltSpace,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The space, obstacles, level path and maximum travel of one eye. */
export interface IObservationEyeProps {
  /** The world volume that must contain the eye. */
  space: IAutoMovieBuiltSpace;

  /** The containment query shared by this space's stations. */
  contains: (point: IAutoMovieVector3) => boolean;

  /** World boxes that can block the eye at its height. */
  obstacles?: readonly IAutoMovieSubjectBox[];

  /** The world starting point in metres, including the sampling height. */
  from: IAutoMovieVector3;

  /** The world target in metres, expected at the starting height. */
  to: IAutoMovieVector3;

  /** The maximum fraction of travel from the start toward the target. */
  reach: number;
}

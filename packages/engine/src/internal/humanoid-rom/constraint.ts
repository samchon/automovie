import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

/* Collect the clinical axis limits of an anatomical joint. */
export function constraint(
  flexion: IAutoMovieAngleRange | null,
  abduction: IAutoMovieAngleRange | null,
  twist: IAutoMovieAngleRange | null,
): IAutoMovieJointConstraint {
  return { flexion, abduction, twist };
}

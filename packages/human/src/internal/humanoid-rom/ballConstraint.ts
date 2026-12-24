import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

/* Extend the clinical intervals with optional rest-relative swing and twist limits. */
export function ballConstraint(
  flexion: IAutoMovieAngleRange | null,
  abduction: IAutoMovieAngleRange | null,
  twist: IAutoMovieAngleRange | null,
  swingDeg: number,
  turn?: IAutoMovieAngleRange,
  reach?: number,
): IAutoMovieJointConstraint {
  return {
    flexion,
    abduction,
    twist,
    swingDeg,
    ...(turn === undefined
      ? {}
      : {
          swingTwist: {
            twist: turn,
            ...(reach === undefined ? {} : { reach }),
          },
        }),
  };
}

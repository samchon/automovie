import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanStationedPerformer,
} from "@automovie/interface";

/** Name every performed member as a performer who starts in their place. */
export function performers(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
): (IAutoMovieMotionHumanPerformer | IAutoMovieMotionHumanStationedPerformer)[] {
  return ensemble.members
    .filter(
      (member: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        member.detail !== "population",
    )
    .map(
      ({
        subject,
        body,
        proficiency,
        attributes,
        place,
      }: IAutoMovieMotionHumanEnsemble.IMember):
        | IAutoMovieMotionHumanPerformer
        | IAutoMovieMotionHumanStationedPerformer => ({
        subject,
        body,
        proficiency,
        attributes,
        ...("formation" in place
          ? { station: place }
          : { at: place.at, yaw: place.yaw }),
      }),
    );
}

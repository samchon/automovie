import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanPerformer,
} from "@automovie/interface";

/**
 * The performers to spread into `AutoMovieMotionHumanPerformance.IInput.performers`: every
 * member that is performed, with its body, place, proficiency and attributes;
 * population members are left out.
 *
 * @param ensemble The ensemble.
 * @returns The performers.
 */
export function performers(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
): IAutoMovieMotionHumanPerformer[] {
  return ensemble.members
    .filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        m.detail !== "population",
    )
    .map(
      (
        m: IAutoMovieMotionHumanEnsemble.IMember,
      ): IAutoMovieMotionHumanPerformer => ({
        subject: m.subject,
        body: m.body,
        at: m.place.at,
        yaw: m.place.yaw,
        proficiency: m.proficiency,
        attributes: m.attributes,
      }),
    );
}

import {
  type AutoMovieKinematicsLooseStopping,
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

/** Name the runs of a leg by what moves in them, before anybody has ended the leg at a second. */
export function coursesOfLegs(
  { staging }: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging">,
  legs: readonly AutoMovieKinematicsLooseStopping.ILooseLeg[],
): readonly AutoMovieKinematicsLooseStopping.ILooseCourse[] {
  return legs.map(({ request, before, runs }) => ({
    bodies: AutoMovieKinematicsStagingNaming.bodiesOfRequest(request),
    members: AutoMovieKinematicsStagingNaming.nameLoose(staging, request),
    before,
    runs,
    stopped: [],
  }));
}

import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/** Name the runs of a leg by what moves in them, before anybody has ended the leg at a second. */
export function coursesOfLegs(
  { staging }: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging">,
  legs: readonly AutoMovieKinematicsLooseStopping.ILooseLeg[],
): readonly AutoMovieKinematicsLooseStopping.ILooseCourse[] {
  return legs.map(({ request, before, runs }) => ({
    bodies: Int32Array.from(new Set(request.members.map(({ part }) => part.body))).sort(),
    leaders: request.leaders,
    members: AutoMovieKinematicsStagingNaming.nameLoose(staging, request),
    before,
    runs,
    stopped: [],
  }));
}

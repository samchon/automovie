import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMovementJoining } from "../../services/AutoMovieKinematicsMovementJoining";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IFinished } from "./IFinished";

/**
 * End a movement at a second for the bodies that begin anew there, with everything that was said of
 * them behind it. Every other body keeps its whole movement.
 *
 * What nobody can tell of no body speaks of the times, and these are planned anew as a whole. So it
 * goes behind the second too, and the new plan tells it again when it still holds.
 *
 * @param finished The movement in the numbers of the new plan.
 * @param bodies Numbers of the bodies that begin there.
 */
export function cutFinished(
  finished: IFinished,
  { staging, reads, schedule: { seconds } }: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "reads" | "schedule">,
  bodies: ReadonlySet<number>,
  second: number,
): IFinished {
  const ids: ReadonlySet<string> = new Set(
    Array.from(bodies, (body) => staging.bodies[body]!.id),
  );
  const isOfBegun = (statement: number): boolean => reads.statements[statement]!.changes.some(
    (body) => bodies.has(body),
  );
  const statements: ReadonlyMap<string, number> = new Map(
    staging.statements.map(({ address }, number) => [
      AutoMovieKinematicsStagingNaming.nameAddress(address),
      number,
    ]),
  );
  const isAgainstBegun = (of: IAutoMovieStagingOpponent): boolean => {
    if (of.type === "limit") return ids.has(of.body);
    const statement: number | undefined = statements.get(
      AutoMovieKinematicsStagingNaming.nameAddress(of.statement),
    );
    return statement !== undefined && isOfBegun(statement);
  };
  const shorten = <Entry extends { readonly interval: IAutoMovieMotionInterval }>(
    one: Entry,
    isCut: boolean,
  ): readonly Entry[] => {
    const { start, end } = one.interval;
    if (!isCut || end <= second) return [one];
    return start < second ? [{ ...one, interval: { start, end: second } }] : [];
  };
  const isBegun = (
    course: AutoMovieKinematicsLooseStopping.ILooseCourse,
  ): boolean => course.bodies.some((body) => bodies.has(body));
  // What moves by itself is played up to the second as the run has it that ends there.
  const pieces: AutoMovieKinematicsStepPlaying.IMovement["pieces"] = AutoMovieKinematicsMovementJoining.layRuns(
    finished.movement.pieces,
    finished.loose.filter(isBegun).flatMap(({ stopped }) => stopped),
  );
  return {
    movement: AutoMovieKinematicsStepPlaying.finish({ ...finished.movement, pieces }, bodies, second),
    loose: finished.loose.map((course) => (isBegun(course)
      ? { ...course, runs: course.stopped }
      : course)),
    held: finished.held.filter(
      (one) => one.second <= second || !isOfBegun(one.statement),
    ),
    rounds: finished.rounds.flatMap((one) =>
      shorten(
        one,
        one.bodies.some((id) => ids.has(id)),
      ),
    ),
    assumed: finished.assumed.filter(
      ({ statement }) => seconds[staging.statements[statement]!.from]! < second || !isOfBegun(statement),
    ),
    untested: finished.untested.flatMap((one) =>
      shorten(one, isAgainstBegun(one.of)),
    ),
    // The leg behind tests every body from its begin on.
    violations: finished.violations.filter(
      ({ interval }) => interval.start < second,
    ),
    told: finished.told.filter(
      (one) => one.second === null || one.second < second || (one.bodies.length > 0 && !one.bodies.some((
        id,
      ) => ids.has(id))),
    ),
  };
}

import type {
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMovementJoining } from "../../services/AutoMovieKinematicsMovementJoining";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IFinished } from "./IFinished";

/**
 * Write a finished movement in the numbers of another reading and plan.
 *
 * What a reading does not have any more goes with everything that names it. The additions are laid
 * anew from their laws, and what a run of loose things remembers of its touches counts only as long
 * as its bodies keep their numbers.
 *
 * @param phases The phases of the new plan.
 */
export function renumberFinished(
  finished: IFinished,
  { bodies, statements }: AutoMovieKinematicsStepPlaying.IReadingNumbers,
  phases: readonly Pick<IAutoMovieResolvedPhase, "interval">[],
): IFinished {
  const { movement } = finished;
  const isSame: boolean = bodies.every((number, body) => number === body);
  // Where every number stays, what is finished stays the same object.
  const isKept: boolean = isSame &&
    statements.every((number, statement) => number === statement);
  const move = <Entry extends { readonly body: number }>(
    entries: readonly Entry[],
  ): readonly Entry[] =>
    isSame ? entries : entries.flatMap((one) => {
      const body: number = bodies[one.body]!;
      return body === -1 ? [] : [body === one.body ? one : { ...one, body }];
    });
  const movePieces = (
    entries: readonly IAutoMovieResolvedPieces[],
  ): readonly IAutoMovieResolvedPieces[] =>
    isKept
      ? entries
      : move(entries).flatMap((one) => {
          const holder: number = one.holder === -1
            ? -1
            : statements[one.holder]!;
          if (one.holder !== -1 && holder === -1) return [];
          return [holder === one.holder ? one : { ...one, holder }];
        });
  const moveBodies = (all: Int32Array): Int32Array => all.map((body) => bodies[body]!).filter((
    body,
  ) => body !== -1).sort();
  const numberOf = (statement: number): number => (statement === -1
    ? -1
    : statements[statement]!);
  const movePart = <Part extends { readonly body: number }>(part: Part): Part => ({
    ...part,
    body: bodies[part.body] ?? -1,
  });
  const moveRun = (
    run: AutoMovieKinematicsLooseStopping.ILooseRun,
  ): AutoMovieKinematicsLooseStopping.ILooseRun => (isKept
    ? run
    : {
        ...run,
        pieces: movePieces(run.pieces),
        loose: move(run.loose),
        ...(run.simulated === undefined ? {} : { simulated: move(run.simulated) }),
        loads: move(run.loads).map((one) => ({
          ...one,
          statement: numberOf(one.statement),
        })),
        events: run.events.flatMap((one) => {
          const [a, b] = [
            movePart(one.a),
            one.b === null ? null : movePart(one.b),
          ];
          return a.body === -1 || b?.body === -1
            ? []
            : [{ ...one, statement: numberOf(one.statement), a, b }];
        }),
        ...(run.opened === undefined ? {} : { opened: move(run.opened) }),
        end: run.end.map((one) => ({ ...one, part: movePart(one.part) })),
        fits: isSame ? run.fits : "",
      });
  return {
    movement: {
      stated: movePieces(movement.stated),
      led: move(movement.led),
      taken: move(movement.taken),
      added: AutoMovieKinematicsMovementJoining.EMPTY_LAYER,
      corrections: movePieces(movement.corrections),
      raised: movePieces(movement.raised),
      moved: isKept ? movement.moved : movement.moved.flatMap((one) => {
        const known = <Entry extends { readonly statement: number }>(
          entries: readonly Entry[],
        ): readonly Entry[] =>
          entries.flatMap((entry) => (statements[entry.statement] === -1 ? [] : [{ ...entry, statement: statements[entry.statement]! }]));
        const targets: AutoMovieKinematicsMovementJoining.IMovedFrame["targets"] = known(one.targets);
        return targets.length === 0 ? [] : [{ ...one, targets, wanted: known(one.wanted) }];
      }),
      masses: movement.masses.map((mass) => {
        // The last one that has begun by then. The first phase begins with the staging.
        const own: number = phases.reduce((last, { interval }, phase) => (interval.start <= mass.interval.start ? phase : last), 0);
        return isSame && own === mass.phase
          ? mass
          : { ...mass, bodies: mass.bodies.map((body) => bodies[body]!).filter((
            body,
          ) => body !== -1), phase: own };
      }),
      // The next leg lays the runs that go on, and measures anew what pushes from outside.
      runs: [],
      outside: AutoMovieKinematicsMovementJoining.EMPTY_OUTSIDE,
      pieces: movePieces(movement.pieces),
      slips: [],
      ...(movement.rests === undefined ? {} : { rests: movement.rests }),
      ...(movement.sunk === undefined ? {} : { sunk: movement.sunk }),
    },
    loose: finished.loose.map((course) => ({
      ...course,
      bodies: moveBodies(course.bodies),
      leaders: moveBodies(course.leaders),
      before: course.before === null ? null : moveRun(course.before),
      runs: course.runs.map(moveRun),
      stopped: course.stopped.map(moveRun),
    })),
    held: isKept ? finished.held : finished.held.flatMap((one) => {
      const statement: number = statements[one.statement]!;
      return statement === -1 ? [] : [{ ...one, statement }];
    }),
    rounds: finished.rounds,
    assumed: isKept ? finished.assumed : finished.assumed.flatMap((one) => {
      const statement: number = statements[one.statement]!;
      return statement === -1 ? [] : [{ ...one, statement }];
    }),
    untested: finished.untested,
    violations: isKept ? finished.violations.filter((one) => one.bodies.length > 0) : finished.violations.flatMap((
      one,
    ) => {
      const statement: number = numberOf(one.statement);
      const concerned: Int32Array = one.bodies.map((body) => bodies[body]!).filter(
        (body) => body !== -1,
      );
      return (one.statement !== -1 && statement === -1) ||
        concerned.length === 0
        ? []
        : [{ ...one, statement, bodies: concerned }];
    }),
    told: finished.told,
  };
}

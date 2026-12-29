import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IFinished } from "./IFinished";

/**
 * Put what the steps have said into the order of the steps.
 *
 * Where some bodies keep the movement of another edition, what was said of them stands in front of the rest. In
 * the order of the steps the answer is the one that a staging without another edition gives.
 */
export function orderFinished(
  finished: IFinished,
  { staging, reads, schedule: { seconds }, steps }: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "reads" | "schedule" | "steps">,
): IFinished {
  const numbers: ReadonlyMap<string, number> = new Map(
    staging.bodies.map(({ id }, body) => [id, body]),
  );
  /** The first step that moves one of some bodies at a second. What no step gave was there before them. */
  const stepOf = (bodies: Iterable<number>, second: number): number => {
    const asked: ReadonlySet<number> = new Set(bodies);
    return steps.findIndex(({ stretches }) =>
      stretches.some(
        ({ body, from, to }) => asked.has(body) && seconds[from]! <= second && second <= seconds[to]!,
      ),
    );
  };
  const order = <Entry>(
    entries: readonly Entry[],
    step: (entry: Entry) => number,
  ): readonly Entry[] =>
    entries.length < 2
      ? entries
      : entries.map((entry) => ({ entry, step: step(entry) })).sort((a, b) => a.step - b.step).map(
          ({ entry }) => entry,
        );
  return {
    ...finished,
    movement: {
      ...finished.movement,
      masses: order(finished.movement.masses, ({ bodies, interval }) =>
        stepOf(bodies, interval.start),
      ),
      taken: order(finished.movement.taken, ({ body, second }) =>
        stepOf([body], second),
      ),
      moved: order(finished.movement.moved, ({ targets }) =>
        Math.min(
          steps.length,
          ...targets.map(({ statement }) => stepOfStatement(statement)),
        ),
      ),
    },
    rounds: order(finished.rounds, ({ bodies, interval }) =>
      stepOf(
        bodies.flatMap((id) => numbers.get(id) ?? []),
        interval.start,
      ),
    ),
    assumed: order(finished.assumed, ({ statement }) =>
      stepOfStatement(statement),
    ),
    told: order(finished.told, ({ bodies, second }) =>
      stepOf(
        bodies.flatMap((id) => numbers.get(id) ?? []),
        second ?? -Infinity,
      ),
    ),
  };

  function stepOfStatement(statement: number): number {
    const { from } = staging.statements[statement]!;
    return stepOf(
      reads.statements[statement]!.changes,
      from === -1 ? Infinity : seconds[from]!,
    );
  }
}

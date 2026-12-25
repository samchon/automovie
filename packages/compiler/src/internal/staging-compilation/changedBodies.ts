import type { IAutoMovieResolvedStatement } from "@automovie/interface";
import {
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

/**
 * Find the bodies whose movement behind a second is another one than was planned before.
 *
 * It begins with the bodies that a statement changes when the statement, its call-off or its
 * seconds behind the second differ. Then come all that read one of these, and all that are
 * worked out together with one. Every other body keeps its curves.
 *
 * Statements are compared by their address, so numbers that moved change nothing.
 *
 * @param props.before The plan that was played up to the second.
 * @param props.after The plan with what is decided there. Its steps begin at the second.
 * @param props.tracked Numbers of its statements that read a frame which another movement
 *   gives, where that has changed behind the second.
 * @param props.begun Ids of bodies that begin anew for another reason. Absent, none.
 * @param props.together Ids of bodies that are worked out together beside those of one step, such as
 *   loose things that are run together. Absent, none.
 * @returns Their ids.
 */
export function changedBodies(props: {
  readonly before: Plan;
  readonly after: Plan & Pick<AutoMovieKinematicsStepPlaying.ITimed, "steps">;
  readonly second: number;
  readonly tracked: readonly number[];
  readonly begun?: Iterable<string>;
  readonly together?: readonly (readonly string[])[];
}): ReadonlySet<string> {
  const { before, after, second, tracked, begun = [], together = [] } = props;
  const tolerance: number = after.staging.staging.tolerance.time;
  const changed: Set<string> = new Set(begun);
  const add = ({ staging, reads }: Plan, statement: number): void =>
    reads.statements[statement]!.changes.forEach((body) =>
      changed.add(staging.bodies[body]!.id),
    );

  const old: ReadonlyMap<string, number> = new Map(
    before.staging.statements.map(({ address }, number) => [
      AutoMovieKinematicsStagingNaming.nameAddress(address),
      number,
    ]),
  );
  const met: Set<number> = new Set();
  for (const [number, { address }] of after.staging.statements.entries()) {
    const earlier: number | undefined = old.get(AutoMovieKinematicsStagingNaming.nameAddress(address));
    if (earlier !== undefined) met.add(earlier);
    if (earlier !== undefined && isSame(before, earlier, after, number))
      continue;
    if (lastsBehind(after, number)) add(after, number);
    if (earlier !== undefined && lastsBehind(before, earlier))
      add(before, earlier);
  }
  for (const number of before.staging.statements.keys())
    if (
    !met.has(number) &&
    lastsBehind(before, number)
  )
    add(before, number);
  tracked.forEach((statement) => add(after, statement));
  const lives: ReadonlyMap<string, readonly number[]> = new Map(
    before.staging.bodies.map((body) => [
      body.id,
      momentsOf(before, [body.from, body.to]),
    ]),
  );
  for (const { id, from, to } of after.staging.bodies) {
    const life: readonly number[] | undefined = lives.get(id);
    if (life === undefined || !isNear(life, momentsOf(after, [from, to])))
      changed.add(id);
  }

  // A body begins anew as a whole, also where only a later one of its stretches reads another one.
  const groups: readonly (readonly string[])[] = after.steps.map(
    ({ stretches }) =>
      stretches.map(({ body }) => after.staging.bodies[body]!.id),
  );
  for (let size: number = -1; size !== changed.size; ) {
    size = changed.size;
    for (const [step, { after: earlier }] of after.steps.entries())
      if (
        [step, ...earlier].some((one) => groups[one]!.some((id) => changed.has(id)))
      )
        groups[step]!.forEach((
        id,
      ) => changed.add(id));
    for (const group of together)
      if (group.some((id) => changed.has(id)))
      group.forEach((
      id,
    ) => changed.add(id));
  }
  return changed;

  function isSame(
    one: Plan,
    first: number,
    other: Plan,
    last: number,
  ): boolean {
    const a: IAutoMovieResolvedStatement = one.staging.statements[first]!;
    const b: IAutoMovieResolvedStatement = other.staging.statements[last]!;
    return (
      JSON.stringify(a.statement) === JSON.stringify(b.statement) &&
      isNear(momentsOf(one, [a.from, a.to, ...a.moments]), momentsOf(other, [b.from, b.to, ...b.moments]))
    );
  }

  /** Whether something of a statement lies behind the second. */
  function lastsBehind(
    { staging, schedule }: Plan,
    statement: number,
  ): boolean {
    const { from, to } = staging.statements[statement]!;
    return from !== -1 && !(schedule.seconds[to]! < second);
  }

  /** The seconds of some moments. What lies before the second is one for all, and so is what never comes. */
  function momentsOf(
    { schedule }: Plan,
    moments: readonly number[],
  ): readonly number[] {
    return moments.map((moment) => {
      const at: number | undefined = moment === -1
        ? undefined
        : schedule.seconds[moment];
      return at === undefined || Number.isNaN(at)
        ? Infinity
        : Math.max(at, second);
    });
  }

  function isNear(one: readonly number[], other: readonly number[]): boolean {
    return one.length === other.length &&
      one.every((at, index) => at === other[index] || Math.abs(at - other[index]!) <= tolerance);
  }
}

/** One plan of a staging, as far as it says what the bodies do. */
type Plan = Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "reads" | "schedule">;

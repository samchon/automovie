import type { IAutoMovieResolvedStatement } from "@automovie/interface";
import {
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import { sameDeclaration } from "./sameDeclaration";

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
 * @param props.led Ids of bodies that read others beside those of the steps, such as loose things in a run
 *   of the plan before. They begin anew with one that leads them, and not the other way round. Absent, none.
 * @returns Their ids.
 */
export function changedBodies(props: {
  readonly before: Plan;
  readonly after: Plan & Pick<AutoMovieKinematicsStepPlaying.ITimed, "steps" | "requests">;
  readonly second: number;
  readonly previous?: Int32Array;
  readonly tracked: readonly number[];
  readonly begun?: Iterable<string>;
  readonly together?: readonly (readonly string[])[];
  readonly led?: readonly { readonly bodies: readonly string[]; readonly leaders: readonly string[] }[];
}): ReadonlySet<string> {
  const { before, after, second, tracked, begun = [], together = [], led = [] } = props;
  const tolerance: number = after.staging.staging.tolerance.time;
  const changed: Set<string> = new Set(begun);
  const add = ({ staging, reads }: Plan, statement: number): void =>
    reads.statements[statement]!.changes.forEach((body) =>
      changed.add(staging.bodies[body]!.id),
    );

  const old: ReadonlyMap<string, number> | undefined = props.previous
    ? undefined
    : new Map(
        before.staging.statements.map(({ address }, number) => [
          AutoMovieKinematicsStagingNaming.nameAddress(address),
          number,
        ]),
      );
  const met: Set<number> = new Set();
  for (const [number, { address }] of after.staging.statements.entries()) {
    const index: number | undefined = props.previous?.[number];
    const earlier: number | undefined = index === -1
      ? undefined
      : (index ?? old?.get(AutoMovieKinematicsStagingNaming.nameAddress(address)));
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
    // A kept piece must fit its new lifetime exactly, even at adjacent floating-point seconds.
    const next: readonly number[] = momentsOf(after, [from, to]);
    if (
      life === undefined ||
      !life.every((at, index) => Object.is(at, next[index]))
    )
      changed.add(id);
  }

  if (changed.size === 0) return changed;

  // All members of a step or group move together. Link each to its first
  // member in both directions, but link separate steps only toward readers.
  const readers = new Map<string, string[]>();
  const leaders = after.steps.map(({ stretches, runs }) =>
    join([
      ...stretches.map(({ body }) => body),
      ...runs.flatMap(({ request }) => after.requests[request]!.members.map((
        { part },
      ) => part.body)),
    ].map((body) => after.staging.bodies[body]!.id)),
  );
  for (const [step, { after: earlier }] of after.steps.entries()) {
    const reader = leaders[step];
    if (reader === undefined) continue;
    for (const previous of earlier) {
      const source = leaders[previous];
      if (source !== undefined) link(source, reader);
    }
  }
  for (const group of together) join(group);
  for (const { bodies, leaders: sources } of led) {
    const reader = join(bodies);
    if (reader !== undefined)
      for (const source of sources) link(source, reader);
  }

  // Set iteration visits each newly reached body once, including in cycles.
  for (const source of changed) {
    const next = readers.get(source);
    if (next) for (const reader of next) changed.add(reader);
  }
  return changed;

  function join(group: readonly string[]): string | undefined {
    const first = group[0];
    if (first === undefined) return undefined;
    for (let i: number = 1; i < group.length; ++i) {
      const other = group[i]!;
      link(first, other);
      link(other, first);
    }
    return first;
  }

  function link(source: string, reader: string): void {
    if (source === reader) return;
    const next = readers.get(source);
    if (next) next.push(reader);
    else readers.set(source, [reader]);
  }

  function isSame(
    one: Plan,
    first: number,
    other: Plan,
    last: number,
  ): boolean {
    const a: IAutoMovieResolvedStatement = one.staging.statements[first]!;
    const b: IAutoMovieResolvedStatement = other.staging.statements[last]!;
    return (
      sameDeclaration(a, b) &&
      isNear(momentsOf(one, [a.from, a.to, ...a.moments, ...a.cuts]), momentsOf(other, [b.from, b.to, ...b.moments, ...b.cuts]))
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
    return moments.map((moment) =>
      moment === -1 ? Infinity : Math.max(schedule.seconds[moment]!, second),
    );
  }

  function isNear(one: readonly number[], other: readonly number[]): boolean {
    return one.length === other.length &&
      one.every((at, index) => at === other[index] || Math.abs(at - other[index]!) <= tolerance);
  }
}

/** One plan of a staging, as far as it says what the bodies do. */
type Plan = Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "reads" | "schedule">;

import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { changedBoundaries } from "./changedBoundaries";
import { intersectsCuts } from "./intersectsCuts";
import { movingOf } from "./movingOf";
import { sameBindings } from "./sameBindings";
import { sameDeclaration } from "./sameDeclaration";
import { sameFittings } from "./sameFittings";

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
  readonly after: Plan;
  readonly second: number;
  readonly previous?: Int32Array;
  readonly tracked: readonly number[];
  readonly begun?: Iterable<string>;
  readonly together?: readonly (readonly string[])[];
  readonly led?: readonly { readonly bodies: readonly string[]; readonly leaders: readonly string[] }[];
}): ReadonlySet<string> {
  const { before, after, second, tracked, begun = [], together = [], led = [] } = props;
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
  // A choice can split a shared phase without changing a statement on
  // this body. Its rates and common mass still read the new partition.
  // The decision itself is the seam of the legs. A cut there leaves what
  // lies behind it in one phase, which is only shorter than before.
  const cuts = changedBoundaries(before.schedule, after.schedule).filter((cut) => cut > second);
  const moving = cuts.length ? new Set([...movingOf(before), ...movingOf(after)]) : undefined;
  const earlierBodies = new Map(before.staging.bodies.map((body) => [body.id, body]));
  for (const { id, from, to, pickup, fittings } of after.staging.bodies) {
    const earlier = earlierBodies.get(id);
    const life = earlier && momentsOf(before, [earlier.from, earlier.to, earlier.pickup ?? -1]);
    // A kept piece must fit its new lifetime exactly, even at adjacent floating-point seconds.
    const next: readonly number[] = momentsOf(after, [from, to, pickup ?? -1]);
    if (
      life === undefined ||
      !sameFittings(before, earlier?.fittings, after, fittings) ||
      !life.every((at, index) => Object.is(at, next[index])) ||
      (moving?.has(id) && next[1]! > second && intersectsCuts(cuts, next[0]!, next[1]!))
    )
      changed.add(id);
  }

  if (changed.size === 0) return changed;

  // All members of a step or group move together. Link each to its first
  // member in both directions, but link separate steps only toward readers.
  const readers: Map<string, Set<string>> = new Map();
  // A removed read may be the only edge from a changed source to a
  // consumer. Index each plan in its own numbering, then forget the union.
  const indexSteps = ({ staging, schedule, steps, requests }: Plan): void => {
    // A beginning that has already been played uses the carried state.
    // At the decision itself the frame must still be read from this leg.
    for (const { id, start, from, fittings } of staging.bodies) {
      for (const fit of fittings ?? [])
        if (schedule.seconds[fit.to]! > second) link(staging.bodies[fit.carrier]!.id, id);
      if (start === null || from < 0 || schedule.seconds[from]! < second) continue;
      const frame = start.in;
      if (frame.type === "derived") changed.add(id);
      else if (frame.body !== -1) link(staging.bodies[frame.body]!.id, id);
    }
    const leaders: readonly (string | undefined)[] = steps.map(({ stretches, runs }) =>
      join([
        ...stretches.map(({ body }) => body),
        ...runs.flatMap(({ request }) => requests[request]!.members.map((
          { part },
        ) => part.body)),
      ].map((body) => staging.bodies[body]!.id)),
    );
    for (const [step, { after: earlier }] of steps.entries()) {
      const reader = leaders[step];
      if (reader === undefined) continue;
      for (const previous of earlier) {
        const source = leaders[previous];
        // If no body can witness the predecessor, no unchanged group
        // can stand for its result. Start the reader and its successors.
        if (source === undefined) changed.add(reader);
        else link(source, reader);
      }
    }
  };
  indexSteps(after);
  if (before.steps !== after.steps || before.staging.bodies !== after.staging.bodies ||
      before.requests !== after.requests || before.schedule.seconds !== after.schedule.seconds)
    indexSteps(before);
  for (const group of together) join(group);
  for (const { bodies, leaders: sources } of led) {
    const reader = join(bodies);
    if (reader !== undefined)
      for (const source of sources) link(source, reader);
  }

  // Set iteration visits each newly reached body once, including in cycles.
  for (const source of changed) {
    const next: ReadonlySet<string> | undefined = readers.get(source);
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
    const next: Set<string> | undefined = readers.get(source);
    if (next) next.add(reader);
    else readers.set(source, new Set([reader]));
  }

  function isSame(
    one: Plan,
    first: number,
    other: Plan,
    last: number,
  ): boolean {
    const a: IAutoMovieResolvedStatement = one.staging.statements[first]!;
    const b: IAutoMovieResolvedStatement = other.staging.statements[last]!;
    // A key before the decision can shape the segment that crosses it. A
    // goal moving onto the decision itself also becomes active there. Only
    // lastsBehind can discard a statement whose work is entirely over.
    const sameMoment = (x: number, y: number): boolean =>
      x === -1 || y === -1 ? x === y : Object.is(one.schedule.seconds[x], other.schedule.seconds[y]);
    return sameDeclaration(a, b) && sameBindings(one, a, other, b) &&
      sameMoment(a.from, b.from) && sameMoment(a.to, b.to) &&
      a.moments.length === b.moments.length && a.cuts.length === b.cuts.length &&
      a.moments.every((moment, i) => sameMoment(moment, b.moments[i]!)) &&
      a.cuts.every((cut, i) => sameMoment(cut, b.cuts[i]!));
  }

  /** Whether something of a statement lies behind the second. */
  function lastsBehind(
    { staging, schedule }: Plan,
    statement: number,
  ): boolean {
    const { from, to } = staging.statements[statement]!;
    return from !== -1 && schedule.seconds[to]! >= second;
  }

  /** The portion of a body lifetime that remains after the decision. */
  function momentsOf(
    { schedule }: Plan,
    moments: readonly number[],
  ): readonly number[] {
    return moments.map((moment) =>
      moment === -1 ? Infinity : Math.max(schedule.seconds[moment]!, second),
    );
  }
}

/** One plan of a staging, as far as it says what the bodies do. */
type Plan = Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "reads" | "schedule" | "steps" | "requests">;

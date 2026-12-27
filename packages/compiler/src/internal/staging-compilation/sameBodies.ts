import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";
import {
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import { equalValues } from "../records/equalValues";
import { sameDeclaration } from "./sameDeclaration";

/**
 * Find the bodies that two editions of a staging move in the same way.
 *
 * Bodies that a statement names together hang together, but for one that stands still. A group of them moves
 * in the same way when everything that is said of it is the same to the last bit, its seconds included, and
 * comes in the same order. Nothing in the one edition can then lead to another answer than in the other one.
 *
 * Where a clearance holds between all bodies they all hang together, so none is found. Things that move by
 * themselves are never found.
 *
 * @param open Ids of the bodies that count as changed.
 * @returns Their numbers in the edition after, with those of the bodies that stand still. Empty when nothing
 *   that moves is among them.
 */
export function sameBodies(
  before: Plan,
  after: Plan,
  open: Iterable<string>,
): ReadonlySet<number> {
  const none: ReadonlySet<number> = new Set();
  if (
    after.staging.staging.clearance !== null ||
    !equalValues(rulesOf(before), rulesOf(after))
  )
    return none;
  const [old, now]: readonly IStated[][] = [before, after].map(readStatements);
  const moving: ReadonlySet<string> = new Set([
    ...movingOf(before),
    ...movingOf(after),
  ]);
  const changed: Set<string> = new Set([
    ...open,
    ...[before, after].flatMap(({ staging, requests }) =>
      requests.flatMap(({ members }) => members.map(({ part }) => staging.bodies[part.body]!.id)),
    ),
  ]);

  const bodies: ReadonlyMap<string, number> = new Map(
    before.staging.bodies.map(({ id }, body) => [id, body]),
  );
  const kept: ReadonlySet<string> = new Set(
    after.staging.bodies.map(({ id }) => id),
  );
  for (const id of bodies.keys()) if (!kept.has(id)) changed.add(id);
  for (const [number, { id }] of after.staging.bodies.entries()) {
    const earlier: number | undefined = bodies.get(id);
    if (earlier === undefined || !isSameBody(before, earlier, after, number))
      changed.add(id);
  }

  const edited: Set<string> = new Set();
  const known: ReadonlyMap<string, IStated> = new Map(
    old!.map((one) => [one.name, one]),
  );
  const met: Set<string> = new Set();
  for (const one of now!) {
    const earlier: IStated | undefined = known.get(one.name);
    if (earlier !== undefined) met.add(one.name);
    if (
      earlier !== undefined &&
      isSameStatement(before, earlier.number, after, one.number)
    )
      continue;
    for (
      const { type, named } of
      [one, ...(earlier === undefined ? [] : [earlier])]
    ) {
      if (named.length === 0 && type !== "instant") return none;
      named.forEach((id) => edited.add(id));
    }
  }
  for (const { name, type, named } of old!) {
    if (met.has(name)) continue;
    if (named.length === 0 && type !== "instant") return none;
    named.forEach((id) => edited.add(id));
  }

  const leads: Map<string, string> = new Map();
  const sizes: Map<string, number> = new Map();
  const groupOf = (id: string): string => {
    let first: string = id;
    for (
      let next: string | undefined = leads.get(first);
      next !== undefined;
      next = leads.get(first)
    )
      first = next;
    if (first !== id) leads.set(id, first);
    return first;
  };
  const moved: Set<string> = new Set(
    [...changed, ...edited].filter((id) => moving.has(id)),
  );
  for (const { named } of [...old!, ...now!]) {
    const group: readonly string[] = named.filter((id) => moving.has(id));
    // A thing that stands still hands on only that it was changed itself.
    if (named.some((id) => !moving.has(id) && changed.has(id)))
      group.forEach((
      id,
    ) => moved.add(id));
    for (const id of group) {
      const [one, other]: readonly string[] = [groupOf(group[0]!), groupOf(id)];
      if (one === other) continue;
      const a: number = sizes.get(one) ?? 1;
      const b: number = sizes.get(other) ?? 1;
      leads.set(a >= b ? other : one, a >= b ? one : other);
      sizes.set(a >= b ? one : other, a + b);
    }
  }
  const anew: Set<string> = new Set(Array.from(moved, groupOf));

  // What is solved together is solved in the order in which it was written.
  const last: Map<string, number> = new Map();
  const follow = (
    kind: string,
    ids: readonly string[],
    earlier: number,
  ): void => {
    for (
      const group of
      new Set(ids.filter((id) => moving.has(id)).map(groupOf))
    ) {
      const name: string = `${kind}/${group}`;
      if (earlier < (last.get(name) ?? 0)) anew.add(group);
      last.set(name, earlier);
    }
  };
  for (const { name, named } of now!)
    if (met.has(name)) follow("statement", named, known.get(name)!.number);
  for (const { id } of after.staging.bodies)
    follow("body", [id], bodies.get(id) ?? 0);

  const same: ReadonlySet<number> = new Set(
    after.staging.bodies.flatMap(({ id }, body) =>
      (moving.has(id) ? anew.has(groupOf(id)) : changed.has(id)) ? [] : [body],
    ),
  );
  return after.staging.bodies.some(
    ({ id }, body) => moving.has(id) && same.has(body),
  )
    ? same
    : none;
}

/** One statement of an edition. */
interface IStated {
  /** Its address as a text. */
  readonly name: string;
  readonly number: number;
  readonly type: IAutoMovieResolvedStatement["statement"]["type"];

  /** Ids of the bodies that it reads or changes. */
  readonly named: readonly string[];
}

/** One edition of a staging at its seconds. */
type Plan = Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "reads" | "schedule" | "opened" | "requests">;

function readStatements({ staging, reads }: Plan): IStated[] {
  return staging.statements.map((one, number) => {
    const { changes, unknowns, loose, masses, carried } = reads.statements[number]!;
    const named: ReadonlySet<number> = new Set([
      ...AutoMovieKinematicsStagingNaming.bodiesOfStatement(staging.statements, one),
      ...changes,
      ...unknowns.map(({ body }) => body),
      ...loose,
      ...masses,
      ...carried,
    ]);
    return {
      name: AutoMovieKinematicsStagingNaming.nameAddress(one.address),
      number,
      type: one.statement.type,
      named: Array.from(named, (body) => staging.bodies[body]!.id),
    };
  });
}

/** Ids of the bodies that move. One that is fixed moves where a statement states, moves or pushes it. */
function movingOf({ staging, reads }: Plan): readonly string[] {
  const stated: ReadonlySet<number> = new Set(
    reads.statements.flatMap(({ changes }) => Array.from(changes)),
  );
  return staging.bodies.flatMap(
    ({ id, fixed }, body) => (fixed && !stated.has(body) ? [] : [id]),
  );
}

/** What holds for the whole staging. */
function rulesOf({ staging: { staging } }: Plan): unknown {
  const { tolerance, gravity, clearance } = staging;
  return { tolerance, gravity, clearance };
}

function isSameBody(
  one: Plan,
  first: number,
  other: Plan,
  last: number,
): boolean {
  const [a, b]: readonly IAutoMovieResolvedBody[] = [
    one.staging.bodies[first]!,
    other.staging.bodies[last]!,
  ];
  const { rig, from, to, ...rest } = a!;
  const { rig: rigNow, from: begins, to: ends, ...now } = b!;
  return (rig === rigNow ||
    (rig.digest !== "" &&
    rig.digest === rigNow.digest)) &&
    equalValues(rest, now) &&
    isSameTime(one, [from, to], other, [begins, ends]);
}

function isSameStatement(
  one: Plan,
  first: number,
  other: Plan,
  last: number,
): boolean {
  const [a, b]: readonly IAutoMovieResolvedStatement[] = [
    one.staging.statements[first]!,
    other.staging.statements[last]!,
  ];
  return sameDeclaration(a!, b!) &&
    isSameTime(one, momentsOf(a!), other, momentsOf(b!)) &&
    equalValues(one.opened.get(first), other.opened.get(last));
}

function momentsOf(
  { from, to, moments, cuts }: IAutoMovieResolvedStatement,
): readonly number[] {
  return [from, to, ...moments, ...cuts];
}

/** Whether moments of two editions come at the same seconds. */
function isSameTime(
  one: Plan,
  first: readonly number[],
  other: Plan,
  last: readonly number[],
): boolean {
  return first.length === last.length && first.every((moment, index) => {
    const now: number = last[index]!;
    return moment === -1 || now === -1
      ? moment === now
      : Object.is(one.schedule.seconds[moment], other.schedule.seconds[now]);
  });
}

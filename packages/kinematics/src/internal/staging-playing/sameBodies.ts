import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { sameInput } from "../span-recalling/sameInput";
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
    !sameInput(rulesOf(before), rulesOf(after))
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
  if (bodies.size !== before.staging.bodies.length || kept.size !== after.staging.bodies.length)
    return none;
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
  if (known.size !== old!.length) return none;
  const met: Set<string> = new Set();
  for (const one of now!) {
    if (met.has(one.name)) return none;
    met.add(one.name);
    const earlier: IStated | undefined = known.get(one.name);
    if (
      earlier !== undefined &&
      earlier.named.length === one.named.length &&
      earlier.named.every((id, index) => id === one.named[index]) &&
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

  const bodyIds: string[] = [];
  const indexById: Map<string, number> = new Map();
  const idIndex = (id: string): number => {
    let index: number | undefined = indexById.get(id);
    if (index === undefined) {
      index = bodyIds.length;
      bodyIds.push(id);
      indexById.set(id, index);
    }
    return index;
  };
  const joins: [number, number][] = [];
  const readers = new Map<string, Set<string>>();
  const link = (source: string, reader: string): void => {
    const next = readers.get(source);
    if (next) next.add(reader);
    else readers.set(source, new Set([reader]));
  };
  for (const { named } of [...old!, ...now!]) {
    const group: readonly string[] = named.filter((id) => moving.has(id));
    if (!group.length) continue;
    // A fixed frame can be read by several otherwise independent groups.
    for (const id of named) if (!moving.has(id)) link(id, group[0]!);
    const lead: number = idIndex(group[0]!);
    for (let i: number = 1; i < group.length; ++i)
      joins.push([lead, idIndex(group[i]!)]);
  }
  const labels: readonly number[] = joins.length === 0
    ? []
    : AutoMovieGeometryDisjointSetOperations.labelDisjointSet(
        bodyIds.length,
        joins,
      );
  const groupOf = (id: string): string => {
    const index: number | undefined = indexById.get(id);
    return index === undefined || labels.length === 0
      ? id
      : bodyIds[labels[index]!]!;
  };
  const anew: Set<string> = new Set(Array.from(changed, groupOf));
  for (const id of edited) if (moving.has(id)) anew.add(groupOf(id));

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
    if (known.has(name)) follow("statement", named, known.get(name)!.number);
  for (const { id } of after.staging.bodies)
    follow("body", [id], bodies.get(id) ?? 0);

  // A start in another body's frame reads that body even in the absence
  // of a statement. Follow both editions toward the reader only. A fixed
  // body can itself start on a carrier and give that place to a group.
  for (const { staging } of [before, after])
    for (const { id, start } of staging.bodies) {
      if (start === null) continue;
      const frame = start.in;
      if (frame.type !== "derived" && frame.body === -1) continue;
      if (frame.type === "derived") {
        // Its mass or carried relations can read more than the named
        // frames. Leave this body to the complete solve.
        anew.add(groupOf(id));
      } else {
        const carrier = staging.bodies[frame.body];
        if (carrier === undefined) anew.add(groupOf(id));
        else link(groupOf(carrier.id), id);
      }
    }
  for (const source of anew)
    for (const target of readers.get(source) ?? []) anew.add(groupOf(target));

  const same: ReadonlySet<number> = new Set(
    after.staging.bodies.flatMap(({ id }, body) =>
      anew.has(groupOf(id)) ? [] : [body],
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
  // The same numeric slot can name a different carrier after a reorder.
  const frame = rest.start?.in;
  if (frame && frame.type !== "derived" && frame.body !== -1 &&
      one.staging.bodies[frame.body]?.id !== other.staging.bodies[frame.body]?.id)
    return false;
  return (rig === rigNow ||
    (rig.digest !== "" &&
    rig.digest === rigNow.digest)) &&
    sameInput(rest, now) &&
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
    sameInput(one.opened.get(first), other.opened.get(last));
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

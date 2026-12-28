import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { resolveTie } from "../stated-ties/resolveTie";
import type { ISpanProblem } from "./ISpanProblem";
import { asksForForces } from "./asksForForces";
import { couplingCoordinates } from "./couplingCoordinates";
import { frameUnknowns } from "./frameUnknowns";
import { prepareHeldReads } from "./prepareHeldReads";
import { statementInterval } from "./statementInterval";

/** Statements that ask something of a pose. What the others do is in the curves already. */
const ASKING: ReadonlySet<string> = new Set([
  "relation",
  "coupling",
  "goal",
  "path",
  "keys",
  "lock",
  "meeting",
  "base",
]);

/** Statements that make another body of one, or move what others ask. */
const CHANGING: ReadonlySet<string> = new Set([
  "replace",
  "cut",
  "shape",
  "manner",
]);

/** Limits that are kept by what the curves of the span alone do not tell. */
const BEYOND: ReadonlySet<string> = new Set(["support", "clearance"]);

/** Index what can affect each unknown, retaining statement priority for the shared text. */
export function prepareSpanIndex(props: AutoMovieKinematicsWorkSharing.IProps) {
  const { staging, reads: { roots, statements } } = props;
  const changing = new Map<number, number[]>();
  const asking = new Map<number, number[]>();
  const bases = new Map<number, IAutoMovieResolvedStatement[]>();
  const ties = new Map<number, number[][]>();
  for (const [number, one] of staging.statements.entries()) {
    const { type } = one.statement;
    if (type === "base") append(bases, one.bodies[0]!, one);
    if (CHANGING.has(type)) {
      for (const body of one.bodies) append(changing, body, number);
      continue;
    }
    if (type !== "addition" && !ASKING.has(type)) continue;
    const parts = type === "addition"
      ? one.frames.flatMap((frame) => frameUnknowns(staging, frame))
      : statements[number]!.unknowns;
    for (const part of parts)
      for (const key of unknownNumbers(roots, part)) append(asking, key, number);
  }
  for (const [body, { rig }] of staging.bodies.entries()) {
    const first = roots[body]! + 1;
    const groups = [
      ...rig.couplings.map((coupling) => couplingCoordinates(rig, coupling)),
      ...rig.shares.map((share) => Array.from(share.coordinates)),
      ...rig.coordinates.flatMap(({ by }, i) => by === null ? [] : [[i, by.coordinate]]),
    ];
    for (const group of groups) {
      const keys = group.map((coordinate) => first + coordinate);
      for (const key of keys) append(ties, key, keys);
    }
  }
  return { changing, asking, bases, ties, held: prepareHeldReads(props) };

  function append<T>(map: Map<number, T[]>, key: number, item: T): void {
    const list = map.get(key);
    if (list === undefined) map.set(key, [item]);
    else list.push(item);
  }
}

/**
 * Gather what a span reads. Forces, changing ties and statements that read other
 * statements require their own solve. A base counts by the corrections it permits.
 */
export function findSpanProblem(
  props: AutoMovieKinematicsWorkSharing.IProps,
  index: ReturnType<typeof prepareSpanIndex>,
  span: IAutoMovieResolvedSpan,
  opened: readonly number[],
): ISpanProblem | null {
  const { staging, schedule, reads, violations } = props;
  const { roots } = reads;
  const { interval: { start, end } } = span;
  const open = new Set(opened);
  if (open.size === 0 || start >= end) return null;
  if (
    Array.from(span.violations, (one: number) => violations[one]!).some((
    { of },
  ): boolean => of.type === "limit" && BEYOND.has(of.field))
  )
    return null;

  const statements: number[] = [];
  const unknowns: IAutoMovieResolvedPart.IUnknown[] = [...span.unknowns];
  const candidates = new Set<number>();
  for (const key of open)
    for (const number of index.asking.get(key) ?? []) candidates.add(number);
  for (const { body } of span.unknowns)
    for (const number of index.changing.get(body) ?? []) candidates.add(number);
  for (const number of [...candidates].sort((a, b) => a - b)) {
    const one = staging.statements[number]!;
    const time: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    if (time === null || time.end < start || time.start > end) continue;
    const { type } = one.statement;
    if (CHANGING.has(type) || type === "addition") return null;
    const read: IAutoMovieResolvedReads.IStatement = reads.statements[number]!;
    if (type === "base") {
      if (
        one.statement.type === "base" &&
        one.statement.correction !== undefined
      )
        statements.push(number);
      continue;
    }
    if (
      asksForForces(one) ||
      (one.statement.type === "coupling" &&
        resolveTie(staging, { ...one, statement: one.statement }).changes) ||
      read.loose.length + read.carried.length + read.statements.length > 0
    )
      return null;
    statements.push(number);
    unknowns.push(
      ...read.unknowns,
      ...read.values.flatMap(({ of }) => keptUnknowns(one, of)),
    );
  }

  const held = index.held(unknowns);
  const numbers = new Set(held.flatMap((unknown) => unknownNumbers(roots, unknown)));
  // Added numbers join the same queue. A share or loop can have many members.
  const seen = new Set<readonly number[]>();
  for (const key of numbers)
    for (const group of index.ties.get(key) ?? []) {
      if (seen.has(group)) continue;
      seen.add(group);
      for (const tied of group) numbers.add(tied);
    }
  const bodies: readonly ISpanProblem.IBody[] = orderBodies().map(
    (body: number) => partsOf(body),
  );
  return { span, statements, bodies, read: numbers, upright: weighs() };


  function keptUnknowns(
    { frames }: IAutoMovieResolvedStatement,
    of: IAutoMovieResolvedReads.IValue["of"],
  ): readonly IAutoMovieResolvedPart.IUnknown[] {
    return of.type === "frame"
      ? frameUnknowns(staging, frames[of.frame]!)
      : frames.flatMap((frame) => frameUnknowns(staging, frame));
  }

  /** The order of the statements and of their fields, and not that of the staging, is the same for two performers. */
  function orderBodies(): readonly number[] {
    const named: readonly number[] = statements.flatMap(
      (number: number): readonly number[] => {
        const { frames, coordinates, bodies: whole, sets } = staging.statements[number]!;
        return [
          ...frames.flatMap(bodiesOf),
          ...coordinates.map(({ body }): number => body),
          ...whole,
          ...sets.flatMap(({ parts }) => parts.map(({ body }): number => body)),
        ];
      },
    );
    // Ties are local to a rig, so they add no other body.
    const read = new Set(held.filter(({ root, coordinates }) => root || coordinates.length)
      .map(({ body }) => body));
    return [...new Set([...named, ...[...read].sort((a, b) => a - b)])].filter(
      (body) => body >= 0 && read.has(body),
    );
  }

  function partsOf(body: number): ISpanProblem.IBody {
    const { rig } = staging.bodies[body]!;
    const first: number = roots[body]! + 1;
    const coordinates: readonly number[] = [...rig.coordinates.keys()].filter(
      (one: number): boolean => numbers.has(first + one),
    );
    const links: Set<number> = new Set();
    const climb = (link: number): void => {
      for (
        let at: number = link;
        at >= 0 && !links.has(at);
        at = rig.links[at]!.parent
      )
        links.add(at);
    };
    if (numbers.has(first - 1)) climb(0);
    for (const coordinate of coordinates)
      climb(rig.coordinates[coordinate]!.link);
    for (const number of statements)
      for (
      const { body: other, link } of
      reads.statements[number]!.ends
    )
      if (
      other ===
      body
    )
      climb(link);
    for (const coupling of rig.couplings)
      if (
        coupling.type === "loop" &&
        couplingCoordinates(rig, coupling).some((
        one: number,
      ): boolean => coordinates.includes(one))
      )
        [coupling.a, coupling.b].forEach((
        { link },
      ): void => climb(link));
    return {
      body,
      root: numbers.has(first - 1),
      links: [...links].sort((a: number, b: number): number => a - b),
      coordinates,
      free: open.has(first - 1),
      open: coordinates.filter((one: number): boolean => open.has(first + one)),
    };
  }

  /** The weight counts for a common mass, for a chain that hangs and for one that follows the way of its carrier. */
  function weighs(): boolean {
    if (AutoMovieGeometryVector3.length(staging.staging.gravity) === 0)
      return false;
    if (
      statements.some((number: number): boolean => reads.statements[number]!.masses.length > 0)
    )
      return true;
    return bodies.some(({ body, links }): boolean => {
      const { rig } = staging.bodies[body]!;
      return rig.ends.some(({ from, links: chain }, end: number): boolean => {
        const { hangs, bend } = rig.rig.ends![end]!;
        return (hangs === true || bend?.type === "travel") && links.includes(from) && chain.every((
          link: number,
        ): boolean => links.includes(link));
      });
    });
  }
}

/** Bodies of a frame in the order in which it names them. */
function bodiesOf(frame: IAutoMovieResolvedFrame): readonly number[] {
  return frame.type === "derived"
    ? [...frame.of.flatMap(bodiesOf), ...frame.bodies]
    : [frame.body];
}

import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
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

/**
 * Gather everything on which the answer of a span rests, or give `null` when that is more
 * than its curves, its statements and its rigs.
 *
 * It is more where a force counts, where a part moves by its own mechanics, where another
 * statement is read by name, where a tie remembers what it found before, and where a balance or
 * the distance to anything near is missed.
 * A base counts with what it lets a correction do, since its keys are in the curves.
 *
 * @param roots Number of the root of each body.
 */
export function findSpanProblem(
  props: AutoMovieKinematicsWorkSharing.IProps,
  roots: Int32Array,
  span: IAutoMovieResolvedSpan,
): ISpanProblem | null {
  const { staging, schedule, reads, violations } = props;
  const { interval: { start, end } } = span;
  const open: ReadonlySet<number> = new Set(
    span.unknowns.flatMap((unknown) => unknownNumbers(roots, unknown)),
  );
  if (open.size === 0 || start >= end) return null;
  if (
    Array.from(span.violations, (one: number) => violations[one]!).some((
    { of },
  ): boolean => of.type === "limit" && BEYOND.has(of.field))
  )
    return null;

  const statements: number[] = [];
  const unknowns: IAutoMovieResolvedPart.IUnknown[] = [...span.unknowns];
  for (const [number, one] of staging.statements.entries()) {
    const time: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    if (time === null || time.end < start || time.start > end) continue;
    const { type } = one.statement;
    if (CHANGING.has(type)) {
      if (span.unknowns.some(({ body }): boolean => one.bodies.includes(body)))
        return null;
      continue;
    }
    if (type === "addition") {
      // An addition that moves a frame moves what a wish on that frame asks.
      if (one.frames.some((frame) => touches(frameUnknowns(staging, frame))))
        return null;
      continue;
    }
    const read: IAutoMovieResolvedReads.IStatement = reads.statements[number]!;
    if (!ASKING.has(type) || !touches(read.unknowns)) continue;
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

  const numbers: Set<number> = new Set(
    prepareHeldReads(props)(unknowns).flatMap((unknown) =>
      unknownNumbers(roots, unknown),
    ),
  );
  for (const [body, { rig }] of staging.bodies.entries())
    tieIn(rig, roots[body]! + 1, numbers);
  const bodies: readonly ISpanProblem.IBody[] = orderBodies().map(
    (body: number) => partsOf(body),
  );
  return { span, statements, bodies, read: numbers, upright: weighs() };

  function touches(some: readonly IAutoMovieResolvedPart.IUnknown[]): boolean {
    return some.flatMap((unknown) => unknownNumbers(roots, unknown)).some(
      (one: number): boolean => open.has(one),
    );
  }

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
    const read = (body: number): boolean => {
      for (
        let number: number = roots[body]!;
        number < roots[body +
        1]!;
        ++number
      )
        if (
        numbers.has(number)
      )
        return true;
      return false;
    };
    return [...new Set([...named, ...staging.bodies.keys()])].filter(
      (body: number): boolean => body >= 0 && read(body),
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

/** Add what couplings, shares and ranges by another value tie to a coordinate that is read. */
function tieIn(
  rig: IAutoMovieResolvedRig,
  first: number,
  numbers: Set<number>,
): void {
  const ties: readonly (readonly number[])[] = [
    ...rig.couplings.map((coupling) => couplingCoordinates(rig, coupling)),
    ...rig.shares.map((share): readonly number[] => Array.from(share.coordinates)),
    ...rig.coordinates.flatMap(({ by }, coordinate: number) => (by === null ? [] : [[coordinate, by.coordinate]])),
  ];
  for (let size: number = -1; size < numbers.size; ) {
    size = numbers.size;
    for (const tie of ties)
      if (
      tie.some((one: number): boolean => numbers.has(first + one))
    )
      for (
      const one of
      tie
    )
      numbers.add(first + one);
  }
}

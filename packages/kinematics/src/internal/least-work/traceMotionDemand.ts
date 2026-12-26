import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStatement,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { listUnknowns } from "../staging-reading/listUnknowns";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { weighLinks } from "../tree-sweep/weighLinks";
import type { IMomentSpan } from "./IMomentSpan";
import type { IStatementDemand } from "./IStatementDemand";
import { addMomentSpan } from "./addMomentSpan";
import { couplingCoordinates } from "./couplingCoordinates";
import { frameUnknowns } from "./frameUnknowns";
import { momentBounds } from "./momentBounds";
import { movingBodies } from "./movingBodies";
import { restedCoordinates } from "./restedCoordinates";
import { statementDemand } from "./statementDemand";
import { wayToLink } from "./wayToLink";
import { wholeBody } from "./wholeBody";

/**
 * Take everything as unread, and walk back from what is read over all that it needs.
 *
 * What only reads each other falls together, which counting readers would not find. A
 * statement counts for a coordinate at whatever time it holds, because a correction grows
 * before it and fades behind it by seconds that nobody knows yet. Only what is needed has
 * times.
 *
 * The balance of a body that something bears reads its whole mass, with all that it
 * carries. So it needs every joint but those whose turning could not be told in the centre.
 *
 * @reference [LLVM](https://github.com/llvm/llvm-project): root-driven liveness marking for dead-work elimination.
 */
export function traceMotionDemand(
  { staging, reads, outputs }: AutoMovieKinematicsMotionDemand.IProps,
): AutoMovieKinematicsMotionDemand.IDemand {
  const { bodies, statements, moments, durations, choices } = staging;
  if (outputs === null)
    return {
      unknowns: bodies.map(({ from, to }, body: number) => ({ unknown: wholeBody(staging, body), from, to })),
      statements: Int32Array.from(statements.keys()),
      unread: new Int32Array(0),
    };

  const roots: Int32Array = numberUnknowns(staging);
  const count: number = roots[bodies.length]!;
  const bound: (from: number, to: number) => number = momentBounds(staging);
  const demands: readonly IStatementDemand[] = statements.map(
    (one: IAutoMovieResolvedStatement, number: number) =>
      statementDemand(staging, one, reads.statements[number]!),
  );
  const writers: readonly number[][] = Array.from(
    { length: count },
    (): number[] => [],
  );
  const ties: readonly number[][] = Array.from(
    { length: count },
    (): number[] => [],
  );
  const instants: ReadonlyMap<number, number> = new Map(
    statements.flatMap(
      ({ statement, from }, number: number): [number, number][] =>
        statement.type === "instant" ? [[from, number]] : [],
    ),
  );
  /** Relations of each body, with the bodies that they may let it carry. */
  const carries: readonly { readonly relation: number; readonly others: readonly number[] }[][] = bodies.map(
    () => [],
  );
  const manners: Map<number, number[]> = new Map();
  for (const [number, one] of statements.entries()) {
    for (
      const unknown of
      new Set(demands[number]!.writes.flatMap((unknown) => unknownNumbers(roots, unknown)))
    )
      writers[unknown]!.push(number);
    if (one.statement.type === "manner")
      for (const named of one.statements)
      manners.set(named, [...(manners.get(named) ?? []), number]);
    if (one.statement.type !== "relation") continue;
    const own: ReadonlySet<number> = new Set(
      one.frames.slice(0, 2).flatMap(movingBodies),
    );
    for (const body of own)
      carries[body]!.push({
        relation: number,
        others: [...own].filter((other: number): boolean => other !== body && !bodies[other]!.fixed && reads.statements[number]!.may.some((
          may,
        ) => may.body === other && may.root)),
      });
  }
  for (const [body, { rig }] of bodies.entries()) {
    const tie = (some: readonly number[]): void => {
      for (const one of some)
        ties[roots[body]! + 1 + one]!.push(...some.filter((
        other: number,
      ): boolean => other !== one).map((
        other: number,
      ): number => roots[body]! + 1 + other));
    };
    for (const coupling of rig.couplings)
      tie(couplingCoordinates(rig, coupling));
    for (const [coordinate, { by }] of rig.coordinates.entries())
      if (
      by !==
      null
    )
      tie([coordinate, by.coordinate]);
  }

  const spans: readonly IMomentSpan[][] = Array.from(
    { length: count },
    (): IMomentSpan[] => [],
  );
  const weights: (readonly IAutoMovieRigMass[] | undefined)[] = [];
  const heavy: (IUnknown | undefined)[] = [];
  const counted: Set<number> = new Set();
  const used: Set<number> = new Set();
  const met: Set<number> = new Set();
  const openUnknowns: { readonly unknown: number; readonly span: IMomentSpan; readonly first: boolean }[] = [];
  const openStatements: number[] = [];
  const openMoments: number[] = [];

  for (const { body, links, channels, from, to } of outputs) {
    const { rig, from: begins, to: ends } = bodies[body]!;
    const span: IMomentSpan = {
      from: bound(from, begins) >= 0 ? begins : from,
      to: bound(ends, to) >= 0 ? ends : to,
    };
    if (bound(span.to, span.from) > 0) continue;
    const scalars: readonly number[] = channels === null
      ? rig.coordinates.flatMap(
          (one: IAutoMovieResolvedCoordinate, coordinate: number): number[] => (one.link < 0
            ? [coordinate]
            : []),
        )
      : Array.from(channels);
    need([{ body, root: false, coordinates: Int32Array.from(scalars) }], span);
    need(
      Array.from(links ?? rig.links.keys(), (link: number): IUnknown =>
        wayToLink(staging, body, link),
      ),
      span,
    );
    if (links === null) needLoose(body, span);
  }
  // What is judged counts even where nobody sees it.
  for (const [number, { statement }] of statements.entries())
    if (
      statement.type === "condition" ||
      (statement.type === "goal" &&
      statement.required === true)
    )
      see(number);
  for (const { moment, when } of choices)
    for (const one of when) {
      if (one === null) continue;
      const at: IMomentSpan = { from: moment, to: moment };
      need(
        one.frames.flatMap((frame) => frameUnknowns(staging, frame)),
        at,
      );
      need(
        one.coordinates.map(
          ({ body, coordinates }): IUnknown => ({
            body,
            root: false,
            coordinates,
          }),
        ),
        at,
      );
      need(
        [...one.bodies, ...one.sets.flatMap(({ parts }) => parts.map((
          { body },
        ): number => body))].map(
          (body: number): IUnknown => wholeBody(staging, body),
        ),
        at,
      );
      one.statements.forEach(see);
    }

  while (openUnknowns.length + openStatements.length + openMoments.length > 0) {
    const number: number | undefined = openStatements.pop();
    if (number !== undefined) readStatement(number);
    const moment: number | undefined = openMoments.pop();
    if (moment !== undefined) readMoment(moment);
    const next = openUnknowns.pop();
    if (next === undefined) continue;
    addNumbers(ties[next.unknown]!, next.span);
    if (!next.first) continue;
    writers[next.unknown]!.forEach(see);
    const body: number = roots.findIndex(
      (root: number, index: number): boolean => root <= next.unknown && next.unknown < roots[index + 1]!,
    );
    meetBody(body);
    const { start, from } = bodies[body]!;
    if (next.unknown === roots[body] && start !== null)
      need(frameUnknowns(staging, start.in), { from, to: from });
  }

  // A distance is asked of what is read on both sides, and it needs nothing else.
  for (const [number, { statement, sets }] of statements.entries())
    if (
      statement.type === "meeting" &&
      sets.every(({ parts }): boolean => parts.some((
      { body },
    ): boolean => met.has(body)))
    )
      counted.add(number);

  const all: readonly number[] = [...statements.keys()];
  return {
    unknowns: bodies.flatMap((_, body: number) => needed(body)),
    statements: Int32Array.from(
      all.filter((number: number): boolean => counted.has(number)),
    ),
    unread: Int32Array.from(
      all.filter((number: number): boolean => !counted.has(number)),
    ),
  };

  function need(unknowns: readonly IUnknown[], span: IMomentSpan): void {
    addNumbers(
      unknowns.flatMap((unknown) => unknownNumbers(roots, unknown)),
      span,
    );
  }

  function addNumbers(numbers: readonly number[], span: IMomentSpan): void {
    if (numbers.length > 0) [span.from, span.to].forEach(use);
    for (const unknown of numbers) {
      const first: boolean = spans[unknown]!.length === 0;
      const joined: IMomentSpan | null = addMomentSpan(
        spans[unknown]!,
        span,
        bound,
      );
      if (joined !== null) openUnknowns.push({ unknown, span: joined, first });
    }
  }

  /** What moves by its own mechanics may meet every body, and nobody knows which before. */
  function needLoose(body: number, span: IMomentSpan): void {
    if ((bodies[body]!.rig.rig.loose ??
      []).length > 0)
      need(bodies.map((
      _,
      other: number,
    ): IUnknown => wholeBody(staging, other)), span);
  }

  function see(number: number): void {
    if (counted.has(number)) return;
    counted.add(number);
    openStatements.push(number);
  }

  function use(moment: number): void {
    if (moment < 0 || used.has(moment)) return;
    used.add(moment);
    openMoments.push(moment);
  }

  function readStatement(number: number): void {
    const { from, to, cuts, moments: named } = statements[number]!;
    [from, to, ...cuts, ...named].forEach(use);
    const { reads: read, span, kept, statements: others, loose, weighed } = demands[number]!;
    [...others, ...(manners.get(number) ?? [])].forEach(see);
    for (const one of kept)
      need(one.reads, { from: one.moment, to: one.moment });
    if (span === null) return;
    need(read, span);
    for (const body of loose) needLoose(body, span);
    // A set is read on while it grows, so what a carried body carries is reached too.
    const group: Set<number> = new Set([
      ...weighed,
      ...reads.statements[number]!.carried,
    ]);
    for (const body of group)
      for (const { others: borne } of carries[body]!)
      for (
      const other of
      borne
    )
      group.add(other);
    need(
      [...group].map((body: number): IUnknown => wholeBody(staging, body)),
      span,
    );
  }

  /** A second that the author fixed waits for nothing, and all others for what they are tied to. */
  function readMoment(moment: number): void {
    const instant: number | undefined = instants.get(moment);
    if (instant !== undefined) see(instant);
    const { between, second } = moments[moment]!;
    if (between !== null) [between.from, between.to].forEach(use);
    if (moment === 0 || second !== null) return;
    for (const { from, to, prefers } of durations) {
      if (from !== moment && to !== moment) continue;
      [from, to].forEach(use);
      if (prefers === null || typeof prefers === "number") continue;
      if (prefers.type === "curve") {
        prefers.keys.forEach(({ moment: key }): void => use(key));
        continue;
      }
      if (prefers.type === "way") {
        need(frameUnknowns(staging, prefers.frame), { from, to });
        need(frameUnknowns(staging, prefers.in), { from, to });
        continue;
      }
      need(frameUnknowns(staging, prefers.frame), { from, to: from });
      need(frameUnknowns(staging, prefers.to), { from: to, to });
    }
  }

  function meetBody(body: number): void {
    if (met.has(body)) return;
    met.add(body);
    const { fixed, rig, from, to } = bodies[body]!;
    [from, to].forEach(use);
    if (fixed || rig.mass === 0 || carries[body]!.length === 0 || !weighs(body))
      return;
    if (AutoMovieGeometryVector3.length(staging.staging.gravity) === 0) return;
    need([heavyOf(body)], { from, to });
    for (const { relation, others } of carries[body]!) {
      const { span } = demands[relation]!;
      if (span !== null) need(others.filter(weighs).map(heavyOf), span);
    }
  }

  /** Whether a mass is known of a body, or can be assumed from its solids. One that never moves needs none. */
  function weighs(body: number): boolean {
    const { fixed, rig } = bodies[body]!;
    return rig.mass !== null ||
      (!fixed && weightsOf(body).some(({ mass }) => mass > 0));
  }

  /** The mass of each link, weighed once however many bodies hang together with this one. */
  function weightsOf(body: number): readonly IAutoMovieRigMass[] {
    weights[body] ??= weighLinks(bodies[body]!.rig).masses;
    return weights[body];
  }

  function heavyOf(body: number): IUnknown {
    heavy[body] ??= listHeavy(body);
    return heavy[body];
  }

  function listHeavy(body: number): IUnknown {
    const { rig } = bodies[body]!;
    const rested: ReadonlySet<number> = restedCoordinates(
      rig,
      weightsOf(body),
      RESTED * staging.staging.tolerance.distance,
    );
    return {
      body,
      root: true,
      coordinates: Int32Array.from(
        [...rig.coordinates.keys()].filter(
          (coordinate: number): boolean => !rested.has(coordinate),
        ),
      ),
    };
  }

  /** What is needed of one body, with those together that are needed at the same times. */
  function needed(
    body: number,
  ): readonly AutoMovieKinematicsMotionDemand.INeeded[] {
    const groups: Map<string, { readonly span: IMomentSpan; readonly numbers: Set<number> }> = new Map();
    for (
      let unknown: number = roots[body]!;
      unknown < roots[body +
      1]!;
      ++unknown
    )
      for (const span of spans[unknown]!) {
        const key: string = `${span.from} ${span.to}`;
        const group = groups.get(key) ?? { span, numbers: new Set<number>() };
        groups.set(key, group);
        group.numbers.add(unknown);
      }
    return [...groups.values()]
      .sort((a, b): number => a.span.from - b.span.from || a.span.to - b.span.to)
      .flatMap(({ span, numbers }) => listUnknowns(roots, numbers).map((
        unknown: IUnknown,
      ) => ({ unknown, ...span })));
  }
}

type IUnknown = IAutoMovieResolvedPart.IUnknown;

/** Part of the tolerance that links read at rest may take from the centre of a mass. */
const RESTED: number = 0.1;

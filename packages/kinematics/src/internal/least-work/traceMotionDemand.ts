import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStatement,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { declaredMasses } from "../mass-movement/declaredMasses";
import { numberOwners } from "../movement-plan/numberOwners";
import { solidGroups } from "../movement-plan/solidGroups";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { listUnknowns } from "../staging-reading/listUnknowns";
import type { IMomentSpan } from "./IMomentSpan";
import type { IStatementDemand } from "./IStatementDemand";
import { addMomentSpan } from "./addMomentSpan";
import { frameUnknowns } from "./frameUnknowns";
import { momentBounds } from "./momentBounds";
import { movingBodies } from "./movingBodies";
import { restedCoordinates } from "./restedCoordinates";
import { statementDemand } from "./statementDemand";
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
  separated?: readonly (readonly number[])[],
): AutoMovieKinematicsMotionDemand.IDemand {
  const { bodies, statements, moments, durations, choices } = staging;
  if (outputs === null)
    return {
      unknowns: bodies.map(({ from, to }, body: number) => ({ unknown: wholeBody(staging, body), from, to })),
      statements: Int32Array.from(statements.keys()),
      unread: new Int32Array(0),
    };

  if (!outputs.length && !choices.some(({ when }) => when.some((one) => one !== null)) &&
    !staging.staging.report?.some((one) => typeof one !== "string" && one.type === "contact-sampling") &&
    !statements.some(({ statement, sets }) => statement.type === "condition" ||
      (statement.type === "goal" && statement.required === true) ||
      (statement.type === "meeting" && !sets.length)))
    return { unknowns: [], statements: new Int32Array(0), unread: Int32Array.from(statements.keys()) };

  const { roots } = reads;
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
  const owners = numberOwners(roots);
  const at: number[][] = Array.from(moments, () => []);
  durations.forEach(({ from, to }, index) => {
    at[from]!.push(index);
    if (from !== to) at[to]!.push(index);
  });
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
      {
        const list = manners.get(named);
        if (list === undefined) manners.set(named, [number]);
        else list.push(number);
      }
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
  const spans: readonly IMomentSpan[][] = Array.from(
    { length: count },
    (): IMomentSpan[] => [],
  );
  const heavy: (IUnknown | undefined)[] = [];
  const counted: Set<number> = new Set();
  const used: Set<number> = new Set();
  const met: Set<number> = new Set();
  let obstacles: Map<number, readonly number[]> | undefined;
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
    if (links === null) {
      // Each joint belongs to exactly one link. Walking every path to the root
      // would visit the same joint once per descendant.
      const whole = wholeBody(staging, body);
      if (channels === null) need([whole], span);
      else {
        const selected = new Set(channels);
        need([{
          ...whole,
          coordinates: whole.coordinates.filter(
            (index) => rig.coordinates[index]!.link >= 0 || selected.has(index),
          ),
        }], span);
      }
      needLoose(body, span);
      continue;
    }
    const scalars: readonly number[] = channels === null
      ? rig.coordinates.flatMap(
          (one: IAutoMovieResolvedCoordinate, coordinate: number): number[] => (one.link < 0
            ? [coordinate]
            : []),
        )
      : Array.from(channels);
    const first = roots[body]!;
    const numbers = scalars.map((coordinate) => first + 1 + coordinate);
    if (links.length) {
      numbers.push(first);
      // Each common ancestor has already contributed its entire path. Keep
      // parent-before-child order within the newly reached part of a path.
      const seen = new Set<number>();
      const path: number[] = [];
      for (const link of links) {
        for (let at = link; at >= 0 && !seen.has(at); at = rig.links[at]!.parent) {
          seen.add(at);
          path.push(at);
        }
        while (path.length) {
          const row = rig.links[path.pop()!]!;
          for (let slot = 0; slot < row.count; ++slot)
            numbers.push(first + 1 + row.first + slot);
        }
      }
    }
    addNumbers(numbers, span);
  }
  // What is judged counts even where nobody sees it.
  for (const [number, { statement }] of statements.entries())
    if (
      statement.type === "condition" ||
      (statement.type === "goal" &&
      statement.required === true)
    )
      see(number);
  for (const part of staging.staging.report ?? [])
    if (
      typeof part !== "string" &&
      part.type === "contact-sampling" &&
      statements[part.statement]?.statement.type === "relation"
    )
      see(part.statement);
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

  const ties: { row: Int32Array; spans: IMomentSpan[] }[][] = Array.from(
    { length: count },
    () => [],
  );
  for (
    const { reads: row } of
    openUnknowns.length + openStatements.length + openMoments.length === 0 ? [] : reads.ties
  ) {
    // Surface coverage and ball limits, like ranges and couplings, can
    // depend on a coordinate even when it is not a free solver variable.
    const tie = { row, spans: [] };
    for (const unknown of row) ties[unknown]!.push(tie);
  }

  while (openUnknowns.length + openStatements.length + openMoments.length > 0) {
    const number: number | undefined = openStatements.pop();
    if (number !== undefined) readStatement(number);
    const moment: number | undefined = openMoments.pop();
    if (moment !== undefined) readMoment(moment);
    const next = openUnknowns.pop();
    if (next === undefined) continue;
    // Every member shares the same row. Propagate a new interval only once across it.
    for (const tie of ties[next.unknown]!) {
      const added = addMomentSpan(tie.spans, next.span, bound);
      if (added !== null) addNumbers(tie.row, added);
    }
    if (!next.first) continue;
    writers[next.unknown]!.forEach(see);
    const body: number = owners[next.unknown]!;
    meetBody(body);
    const { start, from } = bodies[body]!;
    if (next.unknown === roots[body] && start !== null)
      need(frameUnknowns(staging, start.in), { from, to: from });
  }

  // Even a free passage decides the law when both sides are already read.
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

  function addNumbers(
    numbers: readonly number[] | Int32Array,
    span: IMomentSpan,
  ): void {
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
    for (const index of at[moment]!) {
      const { from, to, prefers } = durations[index]!;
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
    // The shared clearance can change either path. Before the paths are laid
    // every other body with solids can be the obstacle, including a fixed one.
    if (staging.staging.clearance !== null) {
      if (!obstacles) {
        obstacles = new Map();
        for (const group of separated ?? solidGroups(staging))
          for (const member of group) obstacles.set(member, group);
      }
      for (const other of obstacles.get(body) ?? []) {
        obstacles.delete(other);
        const life = bodies[other]!;
        need([wholeBody(staging, other)], { from: life.from, to: life.to });
      }
    }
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
    return rig.mass !== null || (!fixed && rig.rig.links.some(
      ({ mass, solids }) => mass === null ? solids.length > 0 : mass.mass > 0,
    ));
  }

  function heavyOf(body: number): IUnknown {
    heavy[body] ??= listHeavy(body);
    return heavy[body];
  }

  function listHeavy(body: number): IUnknown {
    const { rig } = bodies[body]!;
    // Only the motion pass assumes mass from volume. Without stated masses
    // the trace cannot bound the effect of a joint on the centre.
    const masses: readonly IAutoMovieRigMass[] | string = declaredMasses(rig);
    if (typeof masses === "string") return wholeBody(staging, body);
    const rested: ReadonlySet<number> = restedCoordinates(
      rig,
      masses,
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
    type Group = { readonly span: IMomentSpan; readonly numbers: Set<number> };
    const rows = new Map<number, Map<number, Group>>();
    const groups: Group[] = [];
    for (
      let unknown: number = roots[body]!;
      unknown < roots[body +
      1]!;
      ++unknown
    )
      for (const span of spans[unknown]!) {
        let row = rows.get(span.from);
        if (!row) rows.set(span.from, row = new Map());
        let group = row.get(span.to);
        if (!group) {
          group = { span, numbers: new Set() };
          row.set(span.to, group);
          groups.push(group);
        }
        group.numbers.add(unknown);
      }
    return groups
      .sort((a, b): number => a.span.from - b.span.from || a.span.to - b.span.to)
      .flatMap(({ span, numbers }) => listUnknowns(roots, numbers).map((
        unknown: IUnknown,
      ) => ({ unknown, ...span })));
  }
}

type IUnknown = IAutoMovieResolvedPart.IUnknown;

/** Part of the tolerance that links read at rest may take from the centre of a mass. */
const RESTED: number = 0.1;

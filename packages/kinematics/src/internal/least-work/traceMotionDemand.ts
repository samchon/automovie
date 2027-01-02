import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { numberOwners } from "../movement-plan/numberOwners";
import { solidLifetimes } from "../movement-plan/solidLifetimes";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import type { planLegOperations } from "../staging-playing/planLegOperations";
import { listAtoms } from "../staging-reading/listAtoms";
import { listUnknowns } from "../staging-reading/listUnknowns";
import type { IMomentSpan } from "./IMomentSpan";
import type { IStatementDemand } from "./IStatementDemand";
import { addMomentSpan } from "./addMomentSpan";
import { decisionTies } from "./decisionTies";
import { frameUnknowns } from "./frameUnknowns";
import { momentBounds } from "./momentBounds";
import { movingBodies } from "./movingBodies";
import { requiredStatement } from "./requiredStatement";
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
 * What follows its own mechanics can hit every solid and push every body that is not fixed. Nobody
 * knows which before it has run, so one such body joins all solids that may coexist with it.
 *
 * @param separated Groups of bodies whose solids exist together. Absent, all solids are one group.
 * @param falling Bodies with solids that follow their own mechanics. Absent, the clock has not told them.
 *
 * @reference [LLVM](https://github.com/llvm/llvm-project): root-driven liveness marking for dead-work elimination.
 */
export function traceMotionDemand(
  { staging, reads, outputs }: AutoMovieKinematicsMotionDemand.IProps,
  separated?: readonly (readonly number[])[],
  _falling?: ReadonlySet<number>,
  plan?: ReturnType<typeof planLegOperations>,
  decisions?: AutoMovieKinematicsMotionDemand.IDemand,
): AutoMovieKinematicsMotionDemand.IDemand {
  const { bodies, statements, moments, durations, choices } = staging;
  if (outputs === null)
    return {
      unknowns: bodies.map(({ from, to }, body: number) => ({ unknown: wholeBody(staging, body), from, to })),
      statements: Int32Array.from(statements.keys()),
      unread: new Int32Array(0),
    };

  const changing = plan?.decisionTies() ?? decisionTies(bodies);
  if (!decisions && !outputs.length && !changing.length && !choices.some(({ when }) => when.some((one) => one !== null)) &&
    !staging.staging.report?.some((one) => typeof one !== "string" && one.type === "contact-sampling") &&
    !statements.some((row) => requiredStatement(row) ||
      (row.statement.type === "meeting" && !row.sets.length)))
    return { unknowns: [], statements: new Int32Array(0), unread: Int32Array.from(statements.keys()) };

  const { roots } = reads;
  const count: number = roots[bodies.length]!;
  const bound: (from: number, to: number) => number = momentBounds(staging);
  const current = plan?.staging === staging && plan.reads === reads ? plan : undefined;
  const demands: readonly IStatementDemand[] = current?.expand() ?? statements.map(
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
  const instants = new Map<number, number[]>();
  /** Relations of each body, with the bodies that they may let it carry. */
  const carries: readonly {
    readonly relation: number;
    readonly participants: ReadonlySet<number>;
    readonly others: readonly number[];
  }[][] = bodies.map(
    () => [],
  );
  const manners: Map<number, number[]> = new Map();
  for (const [number, one] of statements.entries()) {
    if (one.statement.type === "instant") {
      const same = instants.get(one.from);
      if (same) same.push(number);
      else instants.set(one.from, [number]);
    }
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
        participants: own,
        others: [...own].filter((other: number): boolean => other !== body && !bodies[other]!.fixed && reads.statements[number]!.may.some((
          may,
        ) => may.body === other && may.root)),
      });
  }
  const spans: readonly IMomentSpan[][] = Array.from(
    { length: count },
    (): IMomentSpan[] => [],
  );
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
  // Settling the clock preserves ordinals and appends new contacts. Feed
  // pre-settlement reads through those writers before selecting any work.
  if (decisions) {
    for (const { unknown, from, to } of decisions.unknowns) need([unknown], { from, to });
    decisions.statements.forEach(see);
  }
  for (const unknown of changing) {
    const { from, to } = bodies[unknown.body]!;
    need([unknown], { from, to });
  }
  if (current) current.required.forEach(see);
  else for (const [number, row] of statements.entries())
    if (requiredStatement(row)) see(number);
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
      // The open choice's own second can be infinite. Its condition names
      // the already scheduled moment on which the decision depends.
      const known = one.from >= 0 ? one.from : plan?.choices.get(moment) ?? moment;
      const at: IMomentSpan = { from: known, to: known };
      use(known);
      one.moments.forEach(use);
      one.cuts.forEach(use);
      for (const frame of one.frames) {
        need(frameUnknowns(staging, frame), at);
        readFrameSources(frame, at);
      }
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
      readTravel(one, at.to);
      readLoads(one, [], at);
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
    if (next.unknown === roots[body] && start !== null) {
      need(frameUnknowns(staging, start.in), { from, to: from });
      readFrameSources(start.in, { from, to: from });
    }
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
    const one = statements[number]!;
    const { from, to, cuts, moments: named } = one;
    [from, to, ...cuts, ...named].forEach(use);
    const { reads: read, span, kept, statements: others } = demands[number]!;
    [...others, ...(manners.get(number) ?? [])].forEach(see);
    for (const value of kept)
      need(value.reads, { from: value.moment, to: value.moment });
    if (span === null) return;
    need(read, span);
    for (const frame of one.frames)
      if (frame.type === "derived") readFrameSources(frame, span);
    readTravel(one, span.to);
  }

  /** Travel accumulates the complete relative path from its own named origin. */
  function readTravel(one: IAutoMovieResolvedStatement, to: number): void {
    if (one.frames.length < 2 || !one.moments.length) return;
    const { type } = one.statement;
    if (type !== "goal" && type !== "condition" && type !== "lock" &&
        type !== "addition" && type !== "instant") return;
    const paths = new Map<object, IAutoMovieResolvedFrame[]>();
    for (const atom of listAtoms(one)) {
      if (atom.owner["type"] !== "travel") continue;
      if (atom.type === "frame") {
        const frames = paths.get(atom.owner);
        if (frames) frames.push(atom.frame);
        else paths.set(atom.owner, [atom.frame]);
      } else if (atom.type === "moment" && atom.moment >= 0 && bound(to, atom.moment) <= 0) {
        const span = { from: atom.moment, to };
        for (const frame of paths.get(atom.owner) ?? []) {
          need(frameUnknowns(staging, frame), span);
          readFrameSources(frame, span);
        }
      }
    }
  }

  function readFrameSources(frame: IAutoMovieResolvedFrame, span: IMomentSpan): void {
    if (frame.type === "fixed" || frame.type === "loose") return;
    // The comparison treats base and held frames as constants. Their
    // producers still need the original path and its sample clock.
    if (frame.rule.type === "held" && frame.moment >= 0) {
      use(frame.moment);
      span = { from: frame.moment, to: frame.moment };
    } else if (frame.rule.type === "delayed" && frame.rule.seconds > 0)
      span = { from: 0, to: span.to };
    if (frame.rule.type === "base" || frame.rule.type === "held" || frame.rule.type === "delayed")
      need(frameUnknowns(staging, frame), span);
    for (const child of frame.of) readFrameSources(child, span);
  }

  function readLoads(
    one: IAutoMovieResolvedStatement,
    carried: readonly number[] | Int32Array,
    span: IMomentSpan,
  ): void {
    if (!carried.length && !one.sets.some((set) => set.carried)) return;
    const group = new Set<number>(carried);
    // Event and choice conditions have no ordinary comparison row.
    for (const set of one.sets)
      if (set.carried) for (const { body } of set.parts) group.add(body);
    for (const body of group)
      for (const { relation, others } of carries[body]!) {
        if (!others.length) continue;
        see(relation);
        for (const other of others) group.add(other);
      }
    for (const body of group) need([wholeBody(staging, body)], span);
  }

  /** A second that the author fixed waits for nothing, and all others for what they are tied to. */
  function readMoment(moment: number): void {
    instants.get(moment)?.forEach(see);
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
        readFrameSources(prefers.frame, { from, to });
        readFrameSources(prefers.in, { from, to });
        continue;
      }
      need(frameUnknowns(staging, prefers.frame), { from, to: from });
      need(frameUnknowns(staging, prefers.to), { from: to, to });
      readFrameSources(prefers.frame, { from, to: from });
      readFrameSources(prefers.to, { from: to, to });
    }
  }

  function meetBody(body: number): void {
    if (met.has(body)) return;
    met.add(body);
    const { from, to, pickup, fittings } = bodies[body]!;
    [from, to].forEach(use);
    if (pickup !== undefined) use(pickup);
    for (const fitting of fittings ?? []) {
      use(fitting.from);
      use(fitting.to);
    }
    const clearance = staging.staging.clearance !== null;
    if (clearance) {
      if (!obstacles) {
        obstacles = new Map();
        for (const group of separated ?? solidLifetimes(staging)) {
          for (const member of group) obstacles.set(member, group);
        }
      }
      for (const other of obstacles.get(body) ?? []) {
        obstacles.delete(other);
        const life = bodies[other]!;
        need([wholeBody(staging, other)], { from: life.from, to: life.to });
      }
    }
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

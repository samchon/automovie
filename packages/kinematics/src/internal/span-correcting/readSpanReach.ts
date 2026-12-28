import type { IAutoMovieResolvedSpan } from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { statementBodies } from "../movement-plan/statementBodies";
import type { ISpanReach } from "./ISpanReach";

/** Read the reach of successive spans of one unchanged movement. */
export function prepareSpanReach(
  timed: ITimed,
  movement: Pick<IMovement, "gaps" | "masses" | "runs">,
): (span: IAutoMovieResolvedSpan) => ISpanReach {
  let graph: ReturnType<typeof indexMovement> | undefined;
  return (span) => walkSpan(timed, span, movement, () => {
    graph ??= indexMovement(timed, movement);
    return graph;
  });
}

/**
 * Find what the solve of a span can read, which stays the same while the times and what no correction changes do.
 *
 * Includes every body in `span.unknowns`, every body referenced by any statement reading
 * those unknowns or listed in `span.statements`, every meeting partner and transitive holder
 * of those bodies, and the last second at which one of these statements reads.
 */
export function readSpanReach(
  timed: ITimed,
  span: IAutoMovieResolvedSpan,
  movement: Pick<IMovement, "gaps" | "masses" | "runs">,
): ISpanReach {
  return prepareSpanReach(timed, movement)(span);
}

/** Meetings, gaps, loads and holders stay fixed during a correction. */
function indexMovement(
  { staging, reads, holders }: ITimed,
  { gaps = [], masses, runs }: Pick<IMovement, "gaps" | "masses" | "runs">,
) {
  const solidByBody: Map<number, boolean> = new Map();
  const hasSolids = (body: number): boolean => {
    let solid: boolean | undefined = solidByBody.get(body);
    if (solid === undefined) {
      solid = staging.bodies[body]?.rig.rig.links.some((link) => link.solids.length > 0) ?? false;
      solidByBody.set(body, solid);
    }
    return solid;
  };

  const meetings: Map<number, number[]> = new Map();
  for (const [number, { statement }] of staging.statements.entries()) {
    const read = reads.statements[number];
    if (statement.type !== "meeting" || read === undefined) continue;
    for (
      const body of
      new Set([...read.unknowns, ...read.ends].map((one) => one.body))
    ) {
      const own: number[] | undefined = meetings.get(body);
      if (own === undefined) meetings.set(body, [number]);
      else own.push(number);
    }
  }
  const gapsByBody: Map<number, number[]> = new Map();
  for (const { a, b } of gaps) {
    if (a.body < 0 || b.body < 0) continue;
    let listA: number[] | undefined = gapsByBody.get(a.body);
    if (listA === undefined) {
      listA = [];
      gapsByBody.set(a.body, listA);
    }
    listA.push(b.body);
    if (b.body !== a.body) {
      let listB: number[] | undefined = gapsByBody.get(b.body);
      if (listB === undefined) {
        listB = [];
        gapsByBody.set(b.body, listB);
      }
      listB.push(a.body);
    }
  }
  const massesByBody: Map<number, number[]> = new Map();
  for (let i: number = 0; i < masses.length; ++i) {
    const mass = masses[i]!;
    for (const member of mass.bodies) {
      let list: number[] | undefined = massesByBody.get(member);
      if (list === undefined) {
        list = [];
        massesByBody.set(member, list);
      }
      list.push(i);
    }
  }
  const runsByBody: Map<number, number[]> = new Map();
  for (let i: number = 0; i < runs.length; ++i) {
    const { pieces } = runs[i]!.run;
    const seenInRun: Set<number> = new Set();
    for (const piece of pieces) {
      if (seenInRun.has(piece.body)) continue;
      seenInRun.add(piece.body);
      let list: number[] | undefined = runsByBody.get(piece.body);
      if (list === undefined) {
        list = [];
        runsByBody.set(piece.body, list);
      }
      list.push(i);
    }
  }
  const holdersByBody: Map<number, Int32Array[]> = new Map();
  for (const held of holders) {
    let list: Int32Array[] | undefined = holdersByBody.get(held.body);
    if (list === undefined) {
      list = [];
      holdersByBody.set(held.body, list);
    }
    list.push(held.relations);
  }
  return { meetings, gapsByBody, massesByBody, runsByBody, holdersByBody, hasSolids };
}

function walkSpan(
  { staging, reads, schedule }: ITimed,
  span: IAutoMovieResolvedSpan,
  { masses, runs }: Pick<IMovement, "masses" | "runs">,
  graph: () => ReturnType<typeof indexMovement>,
): ISpanReach {
  const bodies: Set<number> = new Set();
  const seenStatements: Set<number> = new Set();
  const addStatement = (number: number): void => {
    if (seenStatements.has(number)) return;
    seenStatements.add(number);
    const resolved = staging.statements[number];
    const read = reads.statements[number];
    if (read !== undefined && resolved !== undefined)
      for (const body of statementBodies(resolved, read)) bodies.add(body);
  };
  for (const { body, root, coordinates } of span.unknowns) {
    bodies.add(body);
    const bodyReads = reads.bodies[body];
    if (bodyReads !== undefined) {
      if (root) for (const number of bodyReads.root) addStatement(number);
      for (const coordinate of coordinates) {
        const list = bodyReads.coordinates[coordinate];
        if (list !== undefined) for (const number of list) addStatement(number);
      }
    }
  }
  for (const number of span.statements) addStatement(number);

  // Expand transitively through global clearance margins, kept gaps, holders, movement-coupling
  // statements (relations, couplings, bases, paths, additions, meetings), masses, and loose runs
  // so the reach is closed under every dependency read by playMovement and solveSpan.
  let isWide: boolean = staging.staging.clearance === null;
  if (bodies.size > 0) {
    const { meetings, gapsByBody, massesByBody, runsByBody, holdersByBody, hasSolids } = graph();
    const seenMasses = new Set<number>();
    const seenRuns = new Set<number>();
    const isCouplingStatement = (number: number): boolean => {
      const type = staging.statements[number]?.statement.type;
      return (
        type === "relation" ||
        type === "coupling" ||
        type === "base" ||
        type === "path" ||
        type === "addition" ||
        type === "meeting"
      );
    };
    // A set is read on while it grows, so each body is expanded once and the walk ends where nothing new joins.
    for (const body of bodies) {
      if (!isWide && hasSolids(body)) {
        isWide = true;
        for (const other of staging.bodies.keys())
          if (hasSolids(other)) bodies.add(other);
      }
      const gapPeers: readonly number[] | undefined = gapsByBody.get(body);
      if (gapPeers !== undefined)
        for (const peer of gapPeers) bodies.add(peer);
      const bodyReads = reads.bodies[body];
      if (bodyReads !== undefined) {
        for (const number of bodyReads.root)
          if (isCouplingStatement(number)) addStatement(number);
        for (const list of bodyReads.coordinates)
          for (const number of list)
            if (isCouplingStatement(number)) addStatement(number);
      }
      const massIndices: readonly number[] | undefined = massesByBody.get(body);
      if (massIndices !== undefined) {
        for (const idx of massIndices) {
          if (seenMasses.has(idx)) continue;
          seenMasses.add(idx);
          for (const member of masses[idx]!.bodies) bodies.add(member);
        }
      }
      const runIndices: readonly number[] | undefined = runsByBody.get(body);
      if (runIndices !== undefined) {
        for (const idx of runIndices) {
          if (seenRuns.has(idx)) continue;
          seenRuns.add(idx);
          for (const piece of runs[idx]!.run.pieces) bodies.add(piece.body);
        }
      }
      const bodyHolders: readonly Int32Array[] | undefined = holdersByBody.get(body);
      if (bodyHolders !== undefined)
        for (const relations of bodyHolders)
          for (const relation of relations) addStatement(relation);
      const bodyMeetings: readonly number[] | undefined = meetings.get(body);
      if (bodyMeetings !== undefined)
        for (const number of bodyMeetings) addStatement(number);
    }
  }

  let end: number = Math.max(span.interval.end, span.violated.end);
  for (const second of span.seconds) end = Math.max(end, second);
  for (const number of seenStatements) {
    const read = reads.statements[number];
    if (read === undefined) continue;
    for (const kept of read.values) {
      const second: number = schedule.seconds[kept.moment] ?? Infinity;
      if (second > end) end = second;
    }
  }
  return { bodies, end };
}

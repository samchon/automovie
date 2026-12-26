import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Filter `corrections` to those that can affect `solveSpan` for `span` and `between`.
 *
 * Includes every body in `span.unknowns`, every body referenced by any statement reading
 * those unknowns or listed in `span.statements`, every meeting partner and transitive holder
 * of those bodies, and (unless a relevant statement reads a future moment) restricts to
 * corrections that begin at or before the span's end.
 */
export function relevantCorrections(
  timed: ITimed,
  span: IAutoMovieResolvedSpan,
  between: readonly number[],
  corrections: readonly IAutoMovieResolvedPieces[],
  gaps: readonly NonNullable<IMovement["gaps"]>[number][],
  movement?: Pick<IMovement, "masses" | "runs">,
): readonly IAutoMovieResolvedPieces[] {
  if (corrections.length === 0) return [];
  const { staging, reads, holders, schedule } = timed;
  const bodies: Set<number> = new Set();
  const seenStatements: Set<number> = new Set();
  const addStatement = (number: number): void => {
    if (seenStatements.has(number)) return;
    seenStatements.add(number);
    const resolved = staging.statements[number];
    if (resolved !== undefined) {
      for (const body of resolved.bodies) bodies.add(body);
      for (const set of resolved.sets)
        for (const part of set.parts) bodies.add(part.body);
    }
    const read = reads.statements[number];
    if (read === undefined) return;
    for (const one of read.unknowns) bodies.add(one.body);
    for (const one of read.may) bodies.add(one.body);
    for (const body of read.changes) bodies.add(body);
    for (const body of read.loose) bodies.add(body);
    for (const body of read.masses) bodies.add(body);
    for (const body of read.carried) bodies.add(body);
    for (const end of read.ends) bodies.add(end.body);
  };
  for (const { body, root, coordinates } of span.unknowns) {
    bodies.add(body);
    const bodyReads = reads.bodies[body];
    if (bodyReads !== undefined) {
      if (root)
        for (const number of bodyReads.root) addStatement(number);
      for (const coordinate of coordinates) {
        const list = bodyReads.coordinates[coordinate];
        if (list !== undefined)
          for (const number of list) addStatement(number);
      }
    }
  }
  for (const number of span.statements) addStatement(number);

  const hasSolids = (body: number): boolean =>
    staging.bodies[body]?.rig.rig.links.some((link) => link.solids.length > 0) ??
    false;

  // Expand transitively through global clearance margins, kept gaps, holders, movement-coupling
  // statements (relations, couplings, bases, paths, additions, meetings), masses, and loose runs
  // so the returned subset is closed under every dependency read by playMovement and solveSpan.
  const hasGlobalMargin: boolean = staging.staging.clearance !== null;
  const expandedBodies: Set<number> = new Set();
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
  let grew: boolean = true;
  while (grew) {
    grew = false;
    const before: number = bodies.size;
    if (hasGlobalMargin && [...bodies].some(hasSolids)) {
      for (let b: number = 0; b < staging.bodies.length; ++b)
        if (hasSolids(b)) bodies.add(b);
    }
    for (const gap of gaps) {
      if (bodies.has(gap.a.body) || bodies.has(gap.b.body)) {
        if (gap.a.body >= 0) bodies.add(gap.a.body);
        if (gap.b.body >= 0) bodies.add(gap.b.body);
      }
    }
    for (const body of [...bodies]) {
      if (expandedBodies.has(body)) continue;
      expandedBodies.add(body);
      const bodyReads = reads.bodies[body];
      if (bodyReads !== undefined) {
        for (const number of bodyReads.root)
          if (isCouplingStatement(number)) addStatement(number);
        for (const list of bodyReads.coordinates)
          for (const number of list)
            if (isCouplingStatement(number)) addStatement(number);
      }
      if (movement !== undefined) {
        for (const mass of movement.masses) {
          if (!mass.bodies.includes(body)) continue;
          for (const member of mass.bodies) bodies.add(member);
        }
        for (const { run } of movement.runs) {
          if (!run.pieces.some((piece) => piece.body === body)) continue;
          for (const piece of run.pieces) bodies.add(piece.body);
        }
      }
    }
    for (const held of holders) {
      if (!bodies.has(held.body)) continue;
      for (const relation of held.relations) addStatement(relation);
    }
    for (const [number, { statement }] of staging.statements.entries()) {
      if (statement.type !== "meeting" || seenStatements.has(number)) continue;
      const read = reads.statements[number];
      if (
        read !== undefined &&
        (read.unknowns.some((one) => bodies.has(one.body)) ||
          read.ends.some((end) => bodies.has(end.body)))
      )
        addStatement(number);
    }
    grew = bodies.size > before;
  }

  let cutEnd: number = Math.max(
    span.interval.end,
    span.violated.end,
    ...span.seconds,
    ...between,
  );
  for (const number of seenStatements) {
    const read = reads.statements[number];
    if (read === undefined) continue;
    for (const kept of read.values) {
      const second: number = schedule.seconds[kept.moment] ?? Infinity;
      if (second > cutEnd) cutEnd = second;
    }
  }
  return corrections.filter(
    (one) => bodies.has(one.body) && one.interval.start <= cutEnd,
  );
}

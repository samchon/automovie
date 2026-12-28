import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { prepareActivity } from "../frame-moving/prepareActivity";
import { holderLink } from "../frame-owners/holderLink";
import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../pose-joining/findPieces";
import type { IRootSection } from "../root-carrying/IRootSection";
import { statementInterval } from "../schedule-setting/statementInterval";

/** Index the relations and the two ends of each carrying link once for all lifted seconds. */
export function prepareLifts(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  sections: readonly IRootSection[],
) {
  const { staging, reads, schedule: { seconds } } = timed;
  const activity = prepareActivity(staging, seconds);
  const curves = findPieces.prepare(pieces);
  const roots = new Map<number, IRootSection[]>();
  const rows = new Map<number, number[]>();
  const bodies = staging.statements.map((resolved, index) => {
    const read = reads.statements[index]!;
    const own = new Set([...resolved.bodies, ...read.carried, ...read.masses, ...read.loose]);
    for (const { body } of read.unknowns) own.add(body);
    for (const { body } of read.ends) own.add(body);
    for (const body of own) {
      const list = rows.get(body);
      if (list) list.push(index);
      else rows.set(body, [index]);
    }
    return own;
  });
  const links = new Map<number, { other: number; start: number; end: number }[]>();
  function link(body: number, relation: number, start: number, end: number): void {
    const holder = holderLink(staging, body, relation);
    if (!holder || holder.body < 0) return;
    for (const [from, other] of [[body, holder.body], [holder.body, body]] as const) {
      const list = links.get(from);
      if (list) list.push({ other, start, end });
      else links.set(from, [{ other, start, end }]);
    }
  }
  for (const section of sections) {
    const list = roots.get(section.body);
    if (list) list.push(section);
    else roots.set(section.body, [section]);
    if (typeof section.by === "number") link(section.body, section.by, section.interval.start, section.interval.end);
  }
  for (const { body, holder, interval } of pieces)
    if (holder >= 0) link(body, holder, interval.start, interval.end);

  function around(relations: readonly number[], second: number, open: readonly number[] = []) {
    const found = new Set(open);
    const active: number[] = [];
    const bases: number[] = [];
    const seen = new Set<number>();
    for (const index of relations)
      for (const body of bodies[index]!) if (body >= 0) found.add(body);
    for (const body of found) {
      const { fixed, rig } = staging.bodies[body]!;
      if (fixed && !rig.coordinates.length) continue;
      for (const { other, start, end } of links.get(body) ?? [])
        if (start <= second && second <= end) found.add(other);
      for (const index of rows.get(body) ?? []) {
        if (seen.has(index)) continue;
        seen.add(index);
        const resolved = staging.statements[index]!;
        const { type } = resolved.statement;
        if (type === "keys") {
          if (!activity.keys(resolved).has(second)) continue;
        } else {
          if (type !== "base" && type !== "relation" && type !== "coupling" && type !== "goal" && type !== "path") continue;
          const { start, end } = statementInterval(staging, seconds, index);
          if (second < start || second > end) continue;
        }
        if (type === "base") bases.push(index);
        else active.push(index);
        for (const next of bodies[index]!) if (next >= 0) found.add(next);
      }
    }
    return { active: active.sort((a, b) => a - b), bases: bases.sort((a, b) => a - b), bodies: [...found].sort((a, b) => a - b) };
  }
  // The temporary fold used to find intervening lows needs only the two
  // frames and every carrier they can have during the whole interval.
  function between(first: number, last: number, start: number, end: number, changed: readonly IAutoMovieResolvedPieces[]) {
    const found = new Set([...bodies[first]!, ...bodies[last]!, ...changed.map(({ body }) => body)]);
    const chosen: IAutoMovieResolvedPieces[] = [];
    for (const body of found)
      for (const piece of curves.byBody.get(body) ?? []) {
        chosen.push(piece);
        if (piece.holder < 0 || piece.interval.start > end || piece.interval.end < start) continue;
        const owner = holderLink(staging, body, piece.holder);
        if (owner && owner.body >= 0) found.add(owner.body);
      }
    return chosen;
  }
  return { around, between, roots, curves };
}

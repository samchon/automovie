import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/**
 * For a forward decision keep the complete piece to the left of the begin
 * and every later one. A common seam lets the writer omit older whole
 * pieces without cutting a polynomial or changing the side at the question.
 * Anything that can read earlier than that keeps the whole draft.
 */
export function draftWindow(
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  from: number,
): { timed: AutoMovieKinematicsStepPlaying.ITimed; pieces: readonly IAutoMovieResolvedPieces[] } | null {
  const { staging, schedule, reads } = timed;
  const first = schedule.seconds[0]!;
  if (!(from >
    first) || !pieces.length || timed.tracks.length || timed.touches?.length ||
    timed.struck?.size || timed.holders.some(({ holder }) => holder !== -1) ||
    staging.bodies.some(({ rig, layers, start }) => rig.rig.loose?.length || layers?.length || start?.loose) ||
    reads.statements.some((read) => read.values.length) ||
    staging.statements.some(({ frames, statement }) =>
      frames.some((frame) => frame.type !== "fixed") ||
      statement.type === "relation" || statement.type === "lock" || statement.type === "replace")) return null;
  let seam = from;
  for (const { interval, holder, parted } of pieces) {
    if (holder !== -1 || parted?.length) return null;
    if (interval.start < from && interval.end >= from)
      seam = Math.min(seam, interval.start);
  }
  if (seam <= first || seam === from) return null;
  const present = new Set<number>();
  const kept: IAutoMovieResolvedPieces[] = [];
  for (const piece of pieces) {
    if (piece.interval.end <= seam) continue;
    if (piece.interval.start < seam) return null;
    if (piece.interval.start === seam) present.add(piece.body);
    kept.push(piece);
  }
  if (kept.length === pieces.length || staging.bodies.some((
    { from: begin, to },
    body,
  ) =>
    schedule.seconds[begin]! < seam && (schedule.seconds[to]! <= seam || !present.has(body)))) return null;
  const seconds = schedule.seconds.slice();
  seconds[0] = seam;
  return {
    timed: { ...timed, schedule: { ...schedule, seconds } },
    pieces: kept,
  };
}

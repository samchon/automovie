import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { boundFrameCurves } from "../curve-writing/boundFrameCurves";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { findingsOf } from "../finding-placing/findingsOf";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import { holderLink } from "../frame-owners/holderLink";
import { openFit } from "../least-work/openFit";
import type { ITimed } from "../leg-solving/ITimed";
import { cutPieces } from "../piece-joining/cutPieces";
import { layRuns } from "../piece-joining/layRuns";
import { fitRoot } from "../root-carrying/fitRoot";
import { overlaps } from "../staged-motion/overlaps";
import { linkFrame } from "../staging-reporting/linkFrame";

/**
 * Physics advances coupled roots together in the world. Playback stores
 * a carried root in the link that bears it, even when that link itself
 * moves freely. Read the completed run for both sides of every transfer.
 * Keep the simulation's positions and rates, including any residual slip.
 */
export function expressRunRoots(
  timed: ITimed,
  underlying: readonly IAutoMovieResolvedPieces[],
  moved: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const free = new Set<number>();
  for (const piece of moved)
    if (piece.place !== null && piece.holder === -1) free.add(piece.body);
  if (!free.size) return moved;
  const spans = new Map<number, { start: number; end: number; holder: number }[]>();
  for (const { body, phase, holder } of timed.holders) {
    if (holder === -1 || !free.has(body)) continue;
    const { start, end } = timed.schedule.phases[phase]!.interval;
    const own = spans.get(body) ?? [];
    const last = own.at(-1);
    if (last && last.holder === holder && last.end === start) last.end = end;
    else own.push({ start, end, holder });
    spans.set(body, own);
  }
  if (!spans.size) return moved;
  let world: readonly IAutoMovieResolvedPieces[] | undefined;
  return moved.flatMap((piece): readonly IAutoMovieResolvedPieces[] => {
    const { body, place, attitude, interval } = piece;
    const attached = spans.get(body);
    if (!attached || place === null || piece.holder !== -1) return [piece];
    const out: IAutoMovieResolvedPieces[] = [];
    let from = interval.start;
    for (const span of attached) {
      if (!overlaps(interval, span)) continue;
      const bearer = holderLink(timed.staging, body, span.holder);
      if (!bearer || bearer.body === -1) continue;
      const part: IAutoMovieMotionInterval = {
        start: Math.max(interval.start, span.start),
        end: Math.min(interval.end, span.end),
      };
      if (from < part.start) out.push(cutPieces(piece, { start: from, end: part.start }));
      world ??= worldPieces();
      const result = fitRoot({
        timed, body, interval: part, holder: linkFrame(bearer.body, bearer.link),
        within: WORLD_FRAME, done: world,
        own: (second, side) => readFrameCurves(place, attitude, second, side),
        stated: (one) => boundFrameCurves(place, attitude, one),
        bends: [...place.times, ...(attitude?.times ?? [])],
      });
      for (const finding of findingsOf(result)) timed.passes.tell(finding);
      if (result.success && result.value.open) {
        const { bodies, staging } = timed.staging;
        const { start, end } = result.value.open;
        timed.passes.tell({
          ...openFit(`the root of ${bodies[body]!.id}`, staging.tolerance.distance, start, end, "AutoMovieKinematicsStepPlaying.play"),
          segments: ["bodies", body],
        });
      }
      const cut = cutPieces(piece, part);
      out.push(result.success
        ? { ...cut, holder: span.holder, place: result.value.place, attitude: result.value.attitude }
        : cut);
      from = part.end;
    }
    if (!out.length) return [piece];
    if (from < interval.end) out.push(cutPieces(piece, { start: from, end: interval.end }));
    return out;
  });

  // A run can start from declared states alone. layRuns overlays only
  // bodies with an underlying track, so keep the other simulated roots
  // as they are. A bearer with a track still needs its authored joints.
  function worldPieces(): readonly IAutoMovieResolvedPieces[] {
    if (underlying.length === 0) return moved;
    const laid = layRuns(underlying, [{ pieces: moved }]);
    const missing = new Set(free);
    for (const piece of underlying) missing.delete(piece.body);
    if (!missing.size) return laid;
    return [...laid, ...moved.filter((one) => one.place !== null && missing.has(one.body))];
  }
}

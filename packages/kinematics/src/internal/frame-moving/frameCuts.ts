import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { nextCurveKnot } from "../curve-writing/nextCurveKnot";
import { bodiesRead } from "../frame-owners/bodiesRead";
import { holderLink } from "../frame-owners/holderLink";

/**
 * Add the boundaries of the pieces moving some frames, including a
 * carrier's motion, detached links and passes of a repeated curve.
 *
 * With turns, include where any component of a piece reverses inside
 * it. These are candidates in addition to the knots. A composed frame
 * can also turn elsewhere.
 */
export function frameCuts(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  from: number,
  to: number,
  cuts: Set<number>,
  turns: boolean,
): void {
  const bodies = new Set(frames.flatMap((frame) => bodiesRead(staging, frame)));
  const byBody = new Map<number, IAutoMovieResolvedPieces[]>();
  for (const part of pieces) {
    if (part.interval.end <= from || part.interval.start >= to) continue;
    const own = byBody.get(part.body);
    if (own) own.push(part);
    else byBody.set(part.body, [part]);
  }
  for (const body of bodies)
    for (const part of byBody.get(body) ?? []) {
      if (part.holder >= 0) {
        const holder = holderLink(staging, body, part.holder);
        if (holder !== null && holder.body >= 0) bodies.add(holder.body);
      }
      const start = Math.max(from, part.interval.start);
      const end = Math.min(to, part.interval.end);
      cuts.add(start);
      cuts.add(end);
      const links = part.parted?.flatMap((one) => [one.place, one.attitude]) ??
        [];
      for (
        const curve of
        [part.place, part.attitude, ...part.coordinates, ...links]
      ) {
        if (curve === null) continue;
        let at = start;
        while (at < end) {
          const next = Math.min(end, nextCurveKnot(curve, at));
          if (next <= at) break;
          if (turns) {
            const { times, coefficients, repeats, width } = curve;
            const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
              times,
              at,
              "right",
              repeats?.count ?? 1,
            );
            if (!spot.outside) {
              const first = spot.seconds;
              const last = first + (next - at);
              for (let i = 0; i < width; ++i)
                for (
                  const root of
                  AutoMovieGeometryCubicPieceOperations.cubicTurns(coefficients, 4 * (spot.piece * width + i), first, last)
                ) {
                  const second = at + (root - first);
                  if (at < second && second < next) cuts.add(second);
                }
            }
          }
          cuts.add(next);
          at = next;
        }
      }
    }
}

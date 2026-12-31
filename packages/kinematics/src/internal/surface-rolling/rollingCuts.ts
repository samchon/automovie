import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { carryingFrame } from "../least-work/carryingFrame";
import { cutSeconds } from "../least-work/cutSeconds";
import { indexPiecesByBody } from "../least-work/indexPiecesByBody";
import { prepareWayCurves } from "../least-work/prepareWayCurves";
import type { IRollingPair } from "./IRollingPair";

/**
 * List both ends of a time and the seconds between them at which one side of a pair does not
 * move smoothly against the other, rising, or say why that is not known.
 */
export function rollingCuts(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  pair: Pick<IRollingPair, "flat" | "round">,
  interval: IAutoMovieMotionInterval,
): readonly number[] | string {
  if (interval.end <= interval.start) return [interval.start];
  return rollingCuts.prepare(staging, pieces, pair)(interval);
}

export namespace rollingCuts {
  /** Prepare the two ways once, including the bodies carrying either side. */
  export function prepare(
    staging: IAutoMovieResolvedStaging,
    pieces: readonly IAutoMovieResolvedPieces[],
    { flat, round }: Pick<IRollingPair, "flat" | "round">,
    byBody = indexPiecesByBody(pieces),
  ): (interval: IAutoMovieMotionInterval) => readonly number[] | string {
    const edges = new Set<number>();
    const bodies = new Set([flat.body, round.body]);
    for (const body of bodies) {
      if (body < 0) continue;
      for (const one of byBody.get(body) ?? []) {
        edges.add(one.interval.start);
        edges.add(one.interval.end);
        if (one.holder < 0) continue;
        const holder = carryingFrame(staging, one.holder, body);
        if (holder) bodies.add(holder.body);
      }
    }
    const seams = [...edges].sort((a, b) => a - b);
    const curvesOver = prepareWayCurves(staging, pieces, [flat, round], byBody);
    return ({ start, end }) => {
      const cuts = [start];
      if (end <= start) return cuts;
      let low = 0;
      let high = seams.length;
      while (low < high) {
        const mid = low + Math.floor((high - low) / 2);
        if (seams[mid]! <= start) low = mid + 1;
        else high = mid;
      }
      let from = start;
      while (from < end) {
        const stop = Math.min(end, seams[low++] ?? end);
        const part = { start: from, end: stop };
        const curves = curvesOver(null, part);
        if (typeof curves === "string") return curves;
        const seconds = cutSeconds(curves, part, []);
        for (let i = 1; i < seconds.length; ++i) cuts.push(seconds[i]!);
        from = stop;
      }
      return cuts;
    };
  }
}

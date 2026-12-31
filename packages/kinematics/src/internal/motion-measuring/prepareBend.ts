import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrack } from "./ITrack";
import type { ITrackBend } from "./ITrackBend";
import type { ITrackEnd } from "./ITrackEnd";

/**
 * Read second rates directly when the track supplies them.
 *
 * Otherwise differentiate the quadratic through three rates on the requested side of a cut.
 * A distant origin can round the displacement away even when the rate is exact.
 *
 * @param shortest Greatest time span of the readings, in seconds.
 */
export function prepareBend(
  track: ITrack,
  shortest: number,
): (
  second: number,
  side: AutoMovieCompilerSide,
) => ITrackBend | IMeasureOpen {
  const direct = track.directBend?.();
  if (direct) return direct;
  const cuts: readonly number[] = [...new Set(track.cuts)].sort(
    (a, b) => a - b,
  );
  const readBeside = (
    second: number,
    beside: number,
  ): ITrackBend | IMeasureOpen => {
    const [start, end]: readonly [number, number] = second < beside
      ? [second, beside]
      : [beside, second];
    const from: ITrackEnd | IMeasureOpen = track.read(start, "right");
    if ("type" in from) return from;
    const to: ITrackEnd | IMeasureOpen = track.read(end, "left");
    if ("type" in to) return to;
    const seconds: number = end - start;
    const middle: number = start + seconds / 2;
    const inside: ITrackEnd | IMeasureOpen | null = middle > start && middle < end
      ? track.read(middle, "right")
      : null;
    if (inside && "type" in inside) return inside;
    // The rounded middle need not be equidistant from both ends. Adjacent
    // representable seconds give only the slope through their two rates.
    const left: number = middle - start;
    const right: number = end - middle;
    const bend = (
      a: Float64Array,
      mid: Float64Array | undefined,
      b: Float64Array,
    ): Float64Array =>
      a.map((value, index) => {
        if (!mid) return (b[index]! - value) / seconds;
        const first: number = (mid[index]! - value) / left;
        const last: number = (b[index]! - mid[index]!) / right;
        return second === start
          ? first - (last - first) * (left / seconds)
          : last + (last - first) * (right / seconds);
      });
    return {
      place: bend(from.placeRate, inside?.placeRate, to.placeRate),
      axes: bend(from.axesRate, inside?.axesRate, to.axesRate),
    };
  };
  return (second, side) => {
    // Binary search sorted `cuts` for surrounding cut bounds in O(log C).
    let low: number = 0;
    let high: number = cuts.length;
    while (low < high) {
      const mid: number = (low + high) >> 1;
      if (cuts[mid]! < second) low = mid + 1;
      else high = mid;
    }
    const isCut: boolean = low < cuts.length && cuts[low] === second;
    const prevCut: number = low > 0 ? cuts[low - 1]! : -Infinity;
    const nextIdx: number = isCut ? low + 1 : low;
    const nextCut: number = nextIdx < cuts.length ? cuts[nextIdx]! : Infinity;
    const behind: number = isCut && side === "right"
      ? second
      : Math.max(second - shortest, prevCut);
    const ahead: number = isCut && side === "left"
      ? second
      : Math.min(second + shortest, nextCut);
    // The longer way loses less to rounding. The asked side goes first where both are alike.
    const dAhead: number = Math.abs(ahead - second);
    const dBehind: number = Math.abs(behind - second);
    const ways: number[] = [];
    if (dAhead > dBehind || (dAhead === dBehind && side === "right")) {
      if (ahead !== second) ways.push(ahead);
      if (behind !== second) ways.push(behind);
    } else {
      if (behind !== second) ways.push(behind);
      if (ahead !== second) ways.push(ahead);
    }
    let missing: IMeasureOpen = {
      type: "open",
      missing: "a time in which the movement is smooth",
      halve: false,
    };
    for (const way of ways) {
      const found: ITrackBend | IMeasureOpen = readBeside(second, way);
      if (!("type" in found)) return found;
      missing = found;
    }
    return missing;
  };
}

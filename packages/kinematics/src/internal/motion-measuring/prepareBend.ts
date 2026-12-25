import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrack } from "./ITrack";
import type { ITrackBend } from "./ITrackBend";
import type { ITrackEnd } from "./ITrackEnd";

/**
 * Prepare the second rates of a track, which has readings of its values and first rates alone.
 *
 * They are those of the cubic through the readings at the second and at one beside it. The one beside
 * it never lies behind a cut, because the curves bend there.
 *
 * @param shortest Greatest number of seconds between both readings.
 */
export function prepareBend(
  track: ITrack,
  shortest: number,
): (
  second: number,
  side: AutoMovieCompilerSide,
) => ITrackBend | IMeasureOpen {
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
    const bend = (
      a: Float64Array,
      aRate: Float64Array,
      b: Float64Array,
      bRate: Float64Array,
    ): Float64Array =>
      a.map((value, index) => {
        const mean: number = (6 * (b[index]! - value)) / seconds;
        return second === start
          ? (mean - 4 * aRate[index]! - 2 * bRate[index]!) / seconds
          : (2 * aRate[index]! + 4 * bRate[index]! - mean) / seconds;
      });
    return {
      place: bend(from.place, from.placeRate, to.place, to.placeRate),
      axes: bend(from.axes, from.axesRate, to.axes, to.axesRate),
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

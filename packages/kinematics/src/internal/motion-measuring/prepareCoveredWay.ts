import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrack } from "./ITrack";
import { slideSpan } from "./slideSpan";

/**
 * Prepare the length of the way that a frame covers in another one since a second.
 *
 * It adds up from there, so a part is halved until its own error is a small share of what is
 * asked. Each second is worked out once, from the last known one before it.
 *
 * @param axes Numbers of the axes of the seeing frame along which the way counts.
 * @param resolution Metres to which the whole way is asked.
 * @param shortest Seconds below which nothing is halved.
 * @returns Gives the way at a second that is not before the first one.
 */
export function prepareCoveredWay(
  track: ITrack,
  begun: number,
  ended: number,
  axes: readonly number[],
  resolution: number,
  shortest: number,
): (second: number) => IWay | IMeasureOpen {
  const refine = (start: number, end: number): IWay | IMeasureOpen => {
    const span = track.span(start, end);
    if ("type" in span) return span;
    const { least, most } = slideSpan(span, axes);
    const middle: number = start + (end - start) / 2;
    const share: number = (resolution / 4) * ((end - start) / (ended - begun));
    if (most - least <= share || middle <= start || middle >= end)
      return { least, most, proven: most < Infinity };
    if (end - start <= shortest)
      return most < Infinity
        ? { least, most, proven: true }
        : { least, most: least, proven: false };
    const one: IWay | IMeasureOpen = refine(start, middle);
    if ("type" in one) return one;
    const other: IWay | IMeasureOpen = refine(middle, end);
    return "type" in other ? other : addWays(one, other);
  };
  const cuts: readonly number[] = [...new Set(track.cuts)].sort(
    (a, b) => a - b,
  );
  const known: Map<number, IWay> = new Map([
    [begun, { least: 0, most: 0, proven: true }],
  ]);
  return (second) => {
    const before: IWay | undefined = known.get(second);
    if (before) return before;
    const from: number = Math.max(
      ...[...known.keys()].filter((one) => one < second),
    );
    let way: IWay = known.get(from)!;
    let last: number = from;
    for (
      const next of
      [...cuts.filter((cut) => cut > from && cut < second), second]
    ) {
      const part: IWay | IMeasureOpen = refine(last, next);
      if ("type" in part) return part;
      way = addWays(way, part);
      last = next;
    }
    known.set(second, way);
    return way;
  };
}

/** The least and the greatest way since a second, and whether it is proven. */
interface IWay {
  readonly least: number;
  readonly most: number;
  readonly proven: boolean;
}

function addWays(one: IWay, other: IWay): IWay {
  return {
    least: one.least + other.least,
    most: one.most + other.most,
    proven: one.proven && other.proven,
  };
}

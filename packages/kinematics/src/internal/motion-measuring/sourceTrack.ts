import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
} from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import type { ITrackBend } from "./ITrackBend";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackReader } from "./ITrackReader";
import { prepareBend } from "./prepareBend";
import { readTrack } from "./readTrack";
import { sampleMeasure } from "./sampleMeasure";

/**
 * A distance, an angle, a direction or a speed between two frames, or a rate of it.
 *
 * It is read at single seconds, so its answer over a time is one by samples.
 *
 * @param near The values that are asked for at the begin, or `null`.
 * @param shortest Maximum span of the readings from which a second rate follows.
 */
export function sourceTrack(
  track: ITrack,
  reader: ITrackReader,
  order: 0 | 1 | 2,
  unit: AutoMovieStagingUnit,
  near: readonly [number, number] | null,
  shortest: number,
): IMeasureSource {
  // A span that is halved shows the same seconds again, and a reading depends on nothing that was read before.
  const known: Readonly<Record<AutoMovieCompilerSide, Map<number | "-0", ITrackEnd | IMeasureOpen>>> = {
    left: new Map(),
    right: new Map(),
  };
  const readEnd: ITrack["read"] = (second, side) => {
    const key: number | "-0" = Object.is(second, -0) ? "-0" : second;
    const kept: ITrackEnd | IMeasureOpen | undefined = known[side].get(key);
    if (kept) return kept;
    const found: ITrackEnd | IMeasureOpen = track.read(second, side);
    known[side].set(key, found);
    return found;
  };
  const bendAt = order === 2
    ? prepareBend({ cuts: track.cuts, read: readEnd }, shortest)
    : null;
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
    before: IMeasureRange | null,
  ): IMeasureRange | IMeasureOpen => {
    const end: ITrackEnd | IMeasureOpen = readEnd(second, side);
    if ("type" in end) return end;
    const bend: ITrackBend | IMeasureOpen | null = bendAt
      ? bendAt(second, side)
      : null;
    if (bend !== null && "type" in bend) return bend;
    return readTrack(end, bend, second, reader, order, before, near);
  };
  return {
    unit,
    cuts: track.cuts,
    enclose: (start, end, before) => sampleMeasure(read, start, end, before),
    read: (second, side) => read(second, side, null),
  };
}

import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { ITrack } from "../motion-measuring/ITrack";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";

/**
 * Read a track once for each second and side, for all measures that are taken of it.
 *
 * Only what one of them asks for is read. At a cut each side can have a different pose.
 */
export function shareSamples(track: ITrack): ITrack {
  type Sample = ITrackEnd | IMeasureOpen;
  const left: Map<number | string, Sample> = new Map();
  const right: Map<number | string, Sample> = new Map();
  return {
    cuts: track.cuts,
    read(second: number, side: AutoMovieCompilerSide): Sample {
      const row: Map<number | string, Sample> = side === "left" ? left : right;
      const key: number | string = Object.is(second, -0) ? "-0" : second;
      const found: Sample | undefined = row.get(key);
      if (found !== undefined) return found;
      const value: Sample = track.read(second, side);
      row.set(key, value);
      return value;
    },
  };
}

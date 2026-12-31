import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";

/**
 * Memoize `track.read(second, side)` for one measurement pass so value and derivative
 * sources read each `(second, side)` from the underlying motion player at most once.
 */
export function memoizeTrack(track: ITrack): ITrack {
  const known: Readonly<
    Record<AutoMovieCompilerSide, Map<number | "-0", ITrackEnd | IMeasureOpen>>
  > = {
    left: new Map(),
    right: new Map(),
  };
  return {
    cuts: track.cuts,
    ...(track.directBend && { directBend: track.directBend }),
    read: (second, side) => {
      const key: number | "-0" = Object.is(second, -0) ? "-0" : second;
      const kept: ITrackEnd | IMeasureOpen | undefined = known[side].get(key);
      if (kept !== undefined) return kept;
      const found: ITrackEnd | IMeasureOpen = track.read(second, side);
      known[side].set(key, found);
      return found;
    },
  };
}

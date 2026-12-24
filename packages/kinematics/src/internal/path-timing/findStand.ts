import type { ITimingTrack } from "./ITimingTrack";
import { standsWithin } from "./standsWithin";

/** Parts of each piece in which its least slope is bounded. */
const PARTS = 16;

/**
 * A parameter at which a place or an attitude may stand while the parameter goes on, or
 * `null` when none does.
 *
 * A limit along a length has no bound for the parameter there.
 */
export function findStand(tracks: readonly ITimingTrack[]): number | null {
  for (const track of tracks) {
    if (!track.along) continue;
    for (let piece: number = 0; piece < track.knots.length - 1; ++piece) {
      const width: number = (track.knots[piece + 1] - track.knots[piece]) / PARTS;
      for (let part: number = 0; part < PARTS; ++part)
        if (standsWithin(track, piece, part * width, (part + 1) * width, 0)) return track.knots[piece] + part * width;
    }
  }
  return null;
}

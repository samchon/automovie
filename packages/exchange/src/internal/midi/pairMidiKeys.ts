import type {
  IAutoMovieDecodedScore,
  IAutoMovieScore,
} from "@automovie/interface";

import type { IMidiTrack } from "./IMidiTrack";

/**
 * Pair each note-on with the next note-off of its pitch and channel, walking the events
 * backwards as `getNotesFromEvents` of music21 does. A note-on without one is reported.
 */
export function pairMidiKeys(
  keys: readonly IMidiTrack.IKey[],
  track: number,
  unsupported: IAutoMovieDecodedScore.IUnsupported[],
): Omit<IAutoMovieScore.INote, "seconds">[] {
  const awaiting: Map<number, number> = new Map();
  const paired: Omit<IAutoMovieScore.INote, "seconds">[] = [];
  for (let i: number = keys.length - 1; i >= 0; --i) {
    const { tick, on, channel, pitch, velocity }: IMidiTrack.IKey = keys[i]!;
    const key: number = channel * 128 + pitch;
    if (!on) {
      awaiting.set(key, tick);
      continue;
    }
    const off: number | undefined = awaiting.get(key);
    if (off === undefined)
      unsupported.push({
        kind: "unterminatedNote",
        track,
        tick,
        reason: `pitch ${pitch} on channel ${channel} has no note-off after it`,
      });
    else
      paired.push({
        track,
        channel,
        pitch,
        velocity,
        onset: tick,
        duration: off - tick,
        voice: null,
        staff: null,
        display: null,
        instrument: null,
        grace: null,
        cue: false,
        marks: [],
      });
  }
  return paired.reverse();
}

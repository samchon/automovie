import type { IPreparedTrack } from "./IPreparedTrack";

/** A clip's prepared tracks, their channel keys and its time normalizer. */
export interface IPreparedTracks {
  keys: string[];
  tracks: IPreparedTrack[];
  normalize: (t: number) => number;
}

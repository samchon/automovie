import type { IPreparedTrack } from "./IPreparedTrack";

/** A clip's prepared tracks, their channel keys and its time normalizer. */
export interface IPreparedTracks {
  keys: string[];
  tracks: IPreparedTrack[];

  /** The segment search of each distinct key-time array, by clock index. */
  clocks: ((time: number) => number)[];

  normalize: (t: number) => number;
}

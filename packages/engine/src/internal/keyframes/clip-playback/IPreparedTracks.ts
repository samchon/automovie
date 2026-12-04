import type { IPreparedTrack } from "./IPreparedTrack";

export interface IPreparedTracks {
  keys: string[];
  tracks: IPreparedTrack[];
  normalize: (t: number) => number;
}

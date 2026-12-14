import type { IAutoMovieChannel } from "@automovie/interface";

/** A clip track prepared for reading by time. */
export interface IPreparedTrack {
  channel: IAutoMovieChannel;
  start: number;

  /** The index of the track's shared clock in its clip, or -1 for two keys or fewer. */
  clock: number;

  /** The value at a normalized time, given the segment its clock finds there. */
  read: (time: number, segment: number) => number[];
}

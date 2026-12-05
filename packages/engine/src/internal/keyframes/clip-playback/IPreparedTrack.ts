import { IAutoMovieChannel } from "@automovie/interface";

/** A clip track prepared for reading by time. */
export interface IPreparedTrack {
  channel: IAutoMovieChannel;
  start: number;
  read: (time: number) => number[];
}

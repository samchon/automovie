import { IAutoMovieChannel } from "@automovie/interface";

export interface IPreparedTrack {
  channel: IAutoMovieChannel;
  start: number;
  read: (time: number) => number[];
}

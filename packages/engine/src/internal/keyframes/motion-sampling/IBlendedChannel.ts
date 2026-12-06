import type { AutoMovieArkitChannel } from "@automovie/interface";

/** One channel between two keys: its near weight and its far weights. */
export interface IBlendedChannel {
  channel: AutoMovieArkitChannel;
  from: number;
  to: readonly number[];
}

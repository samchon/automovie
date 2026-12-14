import type { AutoMovieArkitChannel } from "@automovie/interface";

/** Store the single far weight of an admitted channel inline. */
export interface IBlendedChannel {
  channel: AutoMovieArkitChannel;
  from: number;
  to: number | null;
  duplicates: number[] | null;
}

import type { AutoMovieFacialControlChannel } from "@automovie/interface";

/** Store the single far weight of an admitted channel inline. */
export interface IBlendedChannel {
  channel: AutoMovieFacialControlChannel;
  from: number;
  to: number | null;
  duplicates: number[] | null;
}

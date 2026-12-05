import type { IAutoMovieSampledChannel } from "@automovie/interface";
import type { IPreparedTrack } from "./IPreparedTrack";

/** Sample a prepared track at a time as a copy of its channel and value. */
export function sampleTrack(
  track: IPreparedTrack,
  time: number,
): IAutoMovieSampledChannel {
  return { channel: { ...track.channel }, value: track.read(time) };
}

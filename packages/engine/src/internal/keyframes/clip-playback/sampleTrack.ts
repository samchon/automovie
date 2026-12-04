import type { IAutoMovieSampledChannel } from "@automovie/interface";
import type { IPreparedTrack } from "./IPreparedTrack";

export function sampleTrack(
  track: IPreparedTrack,
  time: number,
): IAutoMovieSampledChannel {
  return { channel: { ...track.channel }, value: track.read(time) };
}

import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrackEnd } from "./ITrackEnd";
import { prepareTrack } from "./prepareTrack";
import { prepareVolume } from "./prepareVolume";
import { rangeOf } from "./rangeOf";
import { sampleSeen } from "./sampleSeen";
import { sourceOpen } from "./sourceOpen";

/**
 * The volume of a solid, or of the solids of one link, that lies below the XZ plane of a
 * frame. It is read at single seconds, so its answer over a time is one by samples.
 */
export function sourceVolume(
  context: IMeasureContext,
  of: IAutoMovieResolvedSet,
  plane: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const prepared = prepareVolume(context.staging, of);
  if (typeof prepared === "string") return sourceOpen("m3", prepared);
  const parts = prepared.map(({ frame, below }) => ({
    below,
    track: prepareTrack(context, plane, frame, interval),
  }));
  return {
    unit: "m3",
    cuts: parts.flatMap(({ track }) => track.cuts),
    ...sampleSeen((second, side) => {
      let [least, most]: [number, number] = [0, 0];
      for (const { track, below } of parts) {
        const end: ITrackEnd | IMeasureOpen = track.read(second, side);
        if ("type" in end) return end;
        const one = below(end);
        [least, most] = [least + one[0], most + one[1]];
      }
      const value: number = (least + most) / 2;
      return rangeOf({ least, most, first: value, last: value }, "proof");
    }),
  };
}

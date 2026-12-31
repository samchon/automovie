import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrackEnd } from "./ITrackEnd";
import { addVolume } from "./addVolume";
import { boundDifference } from "./boundDifference";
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
      let sum: readonly [number, number] = [0, 0];
      for (const { track, below } of parts) {
        const end: ITrackEnd | IMeasureOpen = track.read(second, side);
        if ("type" in end) return end;
        sum = addVolume(sum, below(end));
      }
      const [least, most] = sum;
      // A sum outside binary64 cannot decide the requested volume.
      if (least <= most && most < Infinity) {
        const value = AutoMovieGeometryMath.midpoint(least, most);
        const range = rangeOf({ least, most, first: value, last: value }, "proof");
        return least === most ? range : {
          ...range,
          offsets: [[
            boundDifference(least, value, 0, false),
            boundDifference(most, value, 0, true),
          ] as const],
        };
      }
      return { type: "open", missing: "a representable volume interval", halve: false };
    }),
  };
}

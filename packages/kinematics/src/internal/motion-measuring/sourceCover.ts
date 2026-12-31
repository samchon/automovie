import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { heightOf } from "./heightOf";
import { instantRange } from "./instantRange";
import { prepareCover } from "./prepareCover";
import { prepareTrack } from "./prepareTrack";
import { sampleSeen } from "./sampleSeen";
import { sourceOpen } from "./sourceOpen";

/**
 * The share of one site's outline that lies on another one.
 *
 * It lies there while all its corners stay within the tolerance of the plane of the other
 * one, and it lies off while all are further away. It is read at single seconds, so its answer over a
 * time is one by samples.
 */
export function sourceCover(
  context: IMeasureContext,
  of: IAutoMovieResolvedFrame,
  on: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const cover = prepareCover(context.staging, of, on);
  if (typeof cover === "string") return sourceOpen("share", cover);
  const { base, corners, frame, share } = cover;
  const near: number = context.staging.staging.tolerance.distance;
  const track: ITrack = prepareTrack(context, base, frame, interval);
  return {
    unit: "share",
    cuts: track.cuts,
    ...sampleSeen((second, side) => {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      if ("type" in end) return end;
      const lies: readonly boolean[] = corners.map(
        (corner) => Math.abs(heightOf(end, corner)) <= near,
      );
      if (lies.every((one) => one)) {
        const value = share(end);
        // Projection may overflow at an unrepresentable clipping edge.
        return value >= 0 && value < Infinity
          ? instantRange(value)
          : { type: "open", missing: "a representable projected overlap", halve: false };
      }
      return lies.some((one) => one)
        ? {
            type: "open",
            missing: "a site that lies on the other one with all its corners or none",
            halve: true,
          }
        : instantRange(0);
    }),
  };
}

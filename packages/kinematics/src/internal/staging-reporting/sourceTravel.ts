import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { ITrack } from "../motion-measuring/ITrack";
import type { ITrackBend } from "../motion-measuring/ITrackBend";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import { instantRange } from "../motion-measuring/instantRange";
import { prepareBend } from "../motion-measuring/prepareBend";
import { sampleSeen } from "../motion-measuring/sampleSeen";
import { turningOf } from "../motion-measuring/turningOf";

/**
 * How a frame travels as seen from another one: by how much its speed grows, how it turns about
 * `+Y` of the other one and how that changes, or how it turns about its way.
 *
 * It is read at single seconds, so its answer over a time is one by samples.
 *
 * @param shortest Seconds between the two readings from which a second rate follows.
 */
export function sourceTravel(
  track: ITrack,
  of: "gain" | "turn" | "turnGain" | "roll",
  shortest: number,
): IMeasureSource {
  const { RAD2DEG } = AutoMovieGeometryRotationOperations;
  const bendAt = prepareBend(track, shortest);
  return {
    unit: of === "gain" ? "m/s2" : of === "turnGain" ? "deg/s2" : "deg/s",
    cuts: track.cuts,
    ...sampleSeen((second, side) => {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      if ("type" in end) return end;
      if (of === "turn") return instantRange(turningOf(end)[1]! * RAD2DEG);
      if (of === "roll")
        // What stands still travels in no direction.
        return instantRange(shareAlong(turningOf(end), end.placeRate, 0) * RAD2DEG);
      const bend: ITrackBend | IMeasureOpen = bendAt(second, side);
      if ("type" in bend) return bend;
      return instantRange(
        of === "gain"
          ? gainOf(end, bend, side)
          : // No axis turns against its own rate, so the change follows from the second rates alone.
            turningOf({ axes: end.axes, axesRate: bend.axes })[1]! * RAD2DEG,
      );
    }),
  };
}

/**
 * The part of an acceleration along the velocity. A frame at rest has no such direction: when it sets
 * out its speed grows by the whole acceleration, and when it comes to rest it falls by the whole one.
 */
function gainOf(
  { placeRate }: ITrackEnd,
  { place }: ITrackBend,
  side: AutoMovieCompilerSide,
): number {
  const whole: number = Math.sqrt(dot(place, place));
  return shareAlong(place, placeRate, side === "right" ? whole : -whole);
}

/** The part of a vector along another one, or a stated value where that one has no direction. */
function shareAlong(
  vector: Float64Array,
  way: Float64Array,
  still: number,
): number {
  const length: number = Math.sqrt(dot(way, way));
  return length === 0 ? still : dot(vector, way) / length;
}

function dot(a: Float64Array, b: Float64Array): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

export function stationaryMeetingBearing(
  part: IAutoMovieMotionHumanPreparedPart,
  start: number,
  end: number,
): boolean {
  return part.inputs.length === 0 && part.limits.length === 0 &&
    part.tracks.every((track): boolean =>
      track.end <= start || track.start >= end ||
      (track.start <= start && track.end >= end &&
        track.weight === undefined && track.mask === undefined &&
        (track.type === "root"
          ? track.input === undefined && track.position.degree === 0 && track.rotation.degree === 0
          : track.type === "joint" && track.blend === "replace" && track.angles.degree === 0)));
}

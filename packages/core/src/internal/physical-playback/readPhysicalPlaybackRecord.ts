import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

/**
 * Read one decoded record as fresh nested output that shares no object.
 */
export function readPhysicalPlaybackRecord(
  records: Float64Array,
  index: number,
): IAutoMoviePhysicalSegmentState {
  const at: number = index * 13;
  return {
    position: { x: records[at]!, y: records[at + 1]!, z: records[at + 2]! },
    rotation: {
      x: records[at + 3]!,
      y: records[at + 4]!,
      z: records[at + 5]!,
      w: records[at + 6]!,
    },
    velocity: { x: records[at + 7]!, y: records[at + 8]!, z: records[at + 9]! },
    angularVelocity: {
      x: records[at + 10]!,
      y: records[at + 11]!,
      z: records[at + 12]!,
    },
  };
}

import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

/**
 * Decode one stored segment record: thirteen little-endian Float64 fields of
 * position, rotation, velocity and angular velocity.
 */
export function decodePhysicalPlaybackRecord(
  view: DataView,
  offset: number,
): IAutoMoviePhysicalSegmentState {
  function number(field: number): number {
    return view.getFloat64(offset + field * 8, true);
  }
  return {
    position: { x: number(0), y: number(1), z: number(2) },
    rotation: { x: number(3), y: number(4), z: number(5), w: number(6) },
    velocity: { x: number(7), y: number(8), z: number(9) },
    angularVelocity: { x: number(10), y: number(11), z: number(12) },
  };
}

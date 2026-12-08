import type { IAutoMovieVector3 } from "@automovie/interface";

import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { FOLLOW_PATH_MIN_SEGMENT } from "./FOLLOW_PATH_MIN_SEGMENT";
import type { IFollowPathSegment } from "./IFollowPathSegment";

/**
 * Validate the waypoints and cut them into arc-length-addressed stretches.
 */
export function buildFollowPathSegments(waypoints: readonly IAutoMovieVector3[]): IFollowPathSegment[] {
  if (waypoints.length < 2)
    throw new Error("path needs at least two waypoints");
  const segments: IFollowPathSegment[] = [];
  let from: number = 0;
  for (let i: number = 0; i + 1 < waypoints.length; ++i) {
    const dx: number = waypoints[i + 1]!.x - waypoints[i]!.x;
    const dz: number = waypoints[i + 1]!.z - waypoints[i]!.z;
    const stretch: number = Math.hypot(dx, dz);
    if (stretch <= FOLLOW_PATH_MIN_SEGMENT)
      throw new Error(`path waypoints ${i} and ${i + 1} coincide in XZ`);
    const end: number = from + stretch;
    if (end <= from)
      throw new Error(`path stretch ${i} must advance the arc length`);
    segments.push({
      x: waypoints[i]!.x,
      z: waypoints[i]!.z,
      dirX: dx / stretch,
      dirZ: dz / stretch,
      yawDeg: Math.atan2(dx, dz) * RAD2DEG,
      length: stretch,
      from,
    });
    from = end;
  }
  return segments;
}

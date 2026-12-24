import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type { IOrbitAscentPitch } from "./IOrbitAscentPitch";

// PEGAS-MATLAB 26dba6a1 (MIT), MATLAB/flightSim3D.m, natural gravity turn:
// command a one-degree-per-second pitch ramp and hold until prograde.
/** Read the pitch of an ascent's thrust from the vertical and the part its program commands, radians. */
export function orbitAscentPitch(
  { start, angle }: IOrbitAscentPitch,
  t: number,
  ahead: number,
  up: number,
): { angle: number; command: number } {
  if (t < start) return { angle: 0, command: 0 };
  const command: number = Math.min(angle, t - start) *
    AutoMovieGeometryQuaternion.DEG2RAD;
  return {
    angle: ahead > 0 ? Math.max(command, Math.atan2(ahead, up)) : command,
    command,
  };
}

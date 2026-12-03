import type { IAutoMovieQuaternion } from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

export function levelWalkFootPitch(yaw: number, pitch: number): IAutoMovieQuaternion {
  return humanPostureHeading({ yaw, pitch, roll: 0 });
}

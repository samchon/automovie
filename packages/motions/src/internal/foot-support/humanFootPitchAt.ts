import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Pitch projected along the same lateral-axis heading, in clinical degrees.
 */
export function humanFootPitchAt(
  toes: IAutoMovieVector3,
  angle: number,
): number {
  const yaw: number = (angle * Math.PI) / 180;
  return (
    (Math.atan2(toes.y, toes.x * Math.sin(yaw) + toes.z * Math.cos(yaw)) *
      180) /
    Math.PI
  );
}

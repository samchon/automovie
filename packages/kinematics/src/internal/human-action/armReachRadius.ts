import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionGoal } from "@automovie/interface";

/** Shoulder-to-wrist distance in metres at the requested extension limit. */
export function armReachRadius(
  upper: number,
  lower: number,
  margin?: IAutoMovieMotionGoal.IMargin,
): number {
  if (!margin) return upper + lower;
  if (margin.type === "share") return margin.share * (upper + lower);
  // Flexion is zero at extension, the supplement of the triangle's interior angle.
  return Math.sqrt(Math.max(0, upper * upper + lower * lower +
    2 * upper * lower * Math.cos(margin.least * Q.DEG2RAD)));
}

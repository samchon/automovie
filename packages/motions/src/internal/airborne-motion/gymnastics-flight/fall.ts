import { AutoMovieEngineGravity } from "@automovie/engine";

/**
 * The seconds a centre launched at a height with a vertical speed takes to
 * come down to another height.
 * Parameter from: The launch height, metres.
 * Parameter vy: The vertical launch speed, m/s, positive upward.
 * Parameter to: The height it comes down to, metres.
 * Returns: Seconds, positive; null when the parabola never reaches that
 * height on its way down after the launch.
 */
export function fall(from: number, vy: number, to: number): number | null {
  const discriminant: number =
    vy * vy - 2 * AutoMovieEngineGravity.STANDARD * (to - from);
  if (discriminant < 0) return null;
  const t: number =
    (vy + Math.sqrt(discriminant)) / AutoMovieEngineGravity.STANDARD;
  return t > 0 ? t : null;
}

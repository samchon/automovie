import { AutoMovieEngineGravity } from "@automovie/engine";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Solve the later root of y0 + vy t − g t² / 2 = landing in seconds.
 */
export function flight(
  height: number,
  speed: number,
  landing: number,
  on: string,
): number {
  const rise: number = height - landing;
  if (rise < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "on",
      value: on,
      feasible: null,
      reason: `the pelvis at ${height.toFixed(3)} m is below the ${landing.toFixed(3)} m the leap lands at`,
      fix: "leap from higher in the swing",
    });
  const g: number = AutoMovieEngineGravity.STANDARD;
  const root: number = Math.sqrt(speed * speed + 2 * g * rise);
  return speed < 0 ? (2 * rise) / (root - speed) : (speed + root) / g;
}

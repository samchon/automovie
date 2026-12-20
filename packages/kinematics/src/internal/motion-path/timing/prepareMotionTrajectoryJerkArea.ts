import type { IAutoMovieSpeedProfile } from "@automovie/interface";

/**
 * The distance integral over the first `span` seconds of a phase:
 * `from Δ + v0 Δ² / 2 + a Δ³ / 6`.
 */
export function prepareMotionTrajectoryJerkArea(
  phase: IAutoMovieSpeedProfile.IPhase,
  speed: number,
): (span: number) => number {
  return (span: number): number =>
    phase.from * span +
    (speed * span * span) / 2 +
    (phase.acceleration * span * span * span) / 6;
}

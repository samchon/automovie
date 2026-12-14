/**
 * Refuse an integration interval that does not run forward, or a step that is
 * not positive.
 */
export function admitMotionTrajectoryInterval(
  start: number,
  end: number,
  h: number,
): void {
  if (end <= start)
    throw new Error(
      `integrateMotionTrajectory: the interval ${start} to ${end} is not forward`,
    );
  if (h <= 0)
    throw new Error(`integrateMotionTrajectory: the step ${h} is not positive`);
}

import type { IAutoMoviePhysicalTrackingWithdrawn } from "@automovie/interface";

/**
 * Whether a body's default tracking is withdrawn at one tick: its effective
 * strength is zero and no explicit per-joint protective strength is positive.
 */
export function physicalTrackingWithdrawn(
  target: IAutoMoviePhysicalTrackingWithdrawn.ITarget,
): boolean {
  return (
    target.strength === 0 &&
    !Object.values(target.jointStrength ?? {}).some(
      (strength: number): boolean => strength > 0,
    )
  );
}

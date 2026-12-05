import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

/**
 * Compare entry kinematics, contact supports and custody without comparing plan
 * closures.
 */
export function entryState(
  entry: IAutoMovieMotionHumanEntryState | undefined,
): unknown {
  if (entry === undefined) return undefined;
  return [
    entry.time,
    entry.pose,
    entry.posture,
    entry.velocity,
    entry.acceleration,
    entry.feet,
    entry.supports,
    entry.base,
    entry.holds,
    entry.uses,
    entry.from?.name,
    entry.from?.family,
    entry.from?.params,
    entry.from?.offset,
    entry.from?.share,
  ];
}

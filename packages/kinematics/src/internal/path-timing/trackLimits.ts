import type { ITimingTrack } from "./ITimingTrack";
import type { PathLimitKind } from "./PathLimitKind";

/** The limits that a track has. */
export function trackLimits(
  { speed, gain, braking, jerk }: ITimingTrack,
): readonly PathLimitKind[] {
  const all: readonly (readonly [PathLimitKind, number])[] = [
    ["speed", speed],
    ["acceleration", gain],
    ["braking", braking],
    ["jerk", jerk],
  ];
  return all
    .filter(([, limit]: readonly [PathLimitKind, number]): boolean => limit < Infinity)
    .map(([by]: readonly [PathLimitKind, number]): PathLimitKind => by);
}

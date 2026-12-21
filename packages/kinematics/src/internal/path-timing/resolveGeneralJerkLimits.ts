import type { IGeneralJerkMove } from "./IGeneralJerkMove";

/** Resolve and validate positive/negative kinematic limits for a general jerk move. */
export function resolveGeneralJerkLimits(move: IGeneralJerkMove): {
  vMax: number;
  vMin: number;
  aMax: number;
  aMin: number;
  jMax: number;
} | null {
  const vMax = move.maxVelocity;
  const vMin = move.minVelocity ?? -vMax;
  const aMax = move.maxAcceleration;
  const aMin = move.minAcceleration ?? -aMax;
  const jMax = move.maxJerk;
  if (vMax <= 0 || vMin >= 0 || aMax <= 0 || aMin >= 0 || jMax <= 0) return null;
  if (
    move.fromVelocity < vMin ||
    move.fromVelocity > vMax ||
    move.toVelocity < vMin ||
    move.toVelocity > vMax ||
    move.fromAcceleration < aMin ||
    move.fromAcceleration > aMax ||
    move.toAcceleration < aMin ||
    move.toAcceleration > aMax
  ) {
    return null;
  }
  return { vMax, vMin, aMax, aMin, jMax };
}

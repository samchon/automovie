import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

/**
 * Keep a zero joint at its authored value when the quadratic step leaves
 * only a rounding residue that converts to exactly zero radians. This is
 * the same conversion as Core's prepareAxisAngle, before its half angle.
 * Carrying that residue into a keyed stop would ask the curve to retain a
 * displacement that the pose never made.
 */
export function trialCoordinate(
  variable: IAutoMovieMotionHumanJacobian.IVariable,
  key: number,
  seed: number,
  proposed: number,
): number {
  return proposed !== 0 &&
    proposed * (Math.PI / 180) === 0 &&
    variable.kind === "angle" &&
    key === 0 && seed === 0
    ? key
    : proposed;
}

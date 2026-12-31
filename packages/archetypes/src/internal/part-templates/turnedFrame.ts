import type { IStandingBodies } from "./IStandingBodies";

/**
 * Turn a thing about one axis of the model.
 *
 * @param axis The axis, right-handed.
 * @param angle Degrees.
 */
export function turnedFrame(
  axis: "x" | "y" | "z",
  angle: IStandingBodies.Measure,
): IStandingBodies.ITurns {
  return { turns: [{ axis, degrees: angle }] };
}

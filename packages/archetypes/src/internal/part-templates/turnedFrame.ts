import { scaled } from "../authored-measures/scaled";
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
): IStandingBodies.Turn {
  const sine: IStandingBodies.Measure = {
    function: "sin",
    of: scaled(0.5, angle),
  };
  return [
    axis === "x" ? sine : 0,
    axis === "y" ? sine : 0,
    axis === "z" ? sine : 0,
    { function: "cos", of: scaled(0.5, angle) },
  ];
}

import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "./IObjectPart";

/** The turn by an authored angle, degrees and right-handed, about one axis of the object. */
export function tilted(
  axis: "x" | "y" | "z",
  degrees: IObjectPart.Measure,
): IObjectPart.Turn {
  const half: IObjectPart.Measure = scaled<string>(0.5, degrees);
  const sine: IObjectPart.Measure = { function: "sin", of: half };
  return [
    axis === "x" ? sine : 0,
    axis === "y" ? sine : 0,
    axis === "z" ? sine : 0,
    { function: "cos", of: half },
  ];
}

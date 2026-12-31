import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "./IObjectPart";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

/** The turn by an authored angle, degrees and right-handed, about one axis of the object. */
export function tilted(
  axis: "x" | "y" | "z",
  degrees: IObjectPart.Measure,
): IObjectPart.Turn {
  const half: IObjectPart.Measure = scaled<string>(0.5, degrees);
  const sine: IObjectPart.Measure = AutoMovieArchetypeMeasure.sin<string>(half);
  return [
    axis === "x" ? sine : 0,
    axis === "y" ? sine : 0,
    axis === "z" ? sine : 0,
    AutoMovieArchetypeMeasure.cos<string>(half),
  ];
}

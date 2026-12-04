import type { AutoMovieCubicBezierControls3, IAutoMovieCubicBezierCurve64, IAutoMovieHumanHandPalm } from "@automovie/interface";

import { fixedPoint } from "./fixedPoint";

export function fixedCurve(
  value: IAutoMovieHumanHandPalm.IFixedCurveInput,
): IAutoMovieCubicBezierCurve64 {
  if (
    value.type !== "cubicBezier" ||
    value.unit !== "mm" ||
    (value.phaseUnit !== "mm" &&
      value.phaseUnit !== "turn" &&
      value.phaseUnit !== "normalized")
  )
    throw new Error(
      "The fixed F1 curve has an unsupported representation or unit",
    );
  return {
    ...value,
    type: value.type,
    unit: value.unit,
    phaseUnit: value.phaseUnit,
    spans: value.spans.map(
      (span: number[][]): AutoMovieCubicBezierControls3 => {
        if (span.length !== 4)
          throw new Error("A fixed F1 cubic needs four ordered controls");
        return [
          fixedPoint(span[0]!),
          fixedPoint(span[1]!),
          fixedPoint(span[2]!),
          fixedPoint(span[3]!),
        ];
      },
    ),
  };
}

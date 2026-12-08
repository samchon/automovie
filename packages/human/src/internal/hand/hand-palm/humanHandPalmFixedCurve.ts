import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieHumanHandPalm,
} from "@automovie/interface";

import { humanHandPalmFixedPoint } from "./humanHandPalmFixedPoint";

/** Restore cubic tuple widths and literal tags without moving any control. */
export function humanHandPalmFixedCurve(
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
      "The fixed contour curve has an unsupported representation or unit",
    );
  return {
    ...value,
    type: value.type,
    unit: value.unit,
    phaseUnit: value.phaseUnit,
    spans: value.spans.map(
      (span: number[][]): AutoMovieCubicBezierControls3 => {
        if (span.length !== 4)
          throw new Error("A fixed contour cubic needs four ordered controls");
        return [
          humanHandPalmFixedPoint(span[0]!),
          humanHandPalmFixedPoint(span[1]!),
          humanHandPalmFixedPoint(span[2]!),
          humanHandPalmFixedPoint(span[3]!),
        ];
      },
    ),
  };
}

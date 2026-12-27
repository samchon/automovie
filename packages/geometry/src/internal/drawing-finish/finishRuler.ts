import type {
  IAutoMovieModelDrawingFinish,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFinishRuler } from "./IFinishRuler";

export function finishRuler(
  half: IAutoMovieVector3,
  unit: number,
): IFinishRuler {
  const split = (
    measure: IAutoMovieModelDrawingFinish.Measure,
  ): readonly [number, number] =>
    typeof measure === "number" ? [measure, 0] : measure;
  return {
    half,
    unit,
    across: (measure, axis) => {
      const [share, units] = split(measure);
      return share * half[axis] + units * unit;
    },
    along: (measure, axis) => {
      const [share, units] = split(measure);
      return (2 * share - 1) * half[axis] + units * unit;
    },
  };
}

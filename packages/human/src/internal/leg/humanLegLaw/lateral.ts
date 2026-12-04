import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanLegConstruction, IAutoMovieNaturalCubicSpline } from "@automovie/interface";

export function lateral(
  axis: IAutoMovieNaturalCubicSpline[],
  u: number,
  length: number,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): number {
  function value(i: number): number {
    return AutoMovieEngineNaturalSpline.evaluate(axis[i]!, u);
  }
  return (
    value(0) * inputs.scale +
    value(1) * length +
    value(2) * inputs.hip +
    value(3) * inputs.sex * inputs.scale
  );
}

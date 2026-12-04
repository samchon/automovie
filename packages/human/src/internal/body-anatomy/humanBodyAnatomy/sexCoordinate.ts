import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

export function sexCoordinate(measures: IAutoMovieHumanBodyMeasures): number {
  return measures.sex === "female" ? 1 : -1;
}

import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { glutealTable } from "./glutealTable";

export function glutealAmplitude(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): number {
  return glutealTable(measures).values.amplitude * measures.stature * scale;
}

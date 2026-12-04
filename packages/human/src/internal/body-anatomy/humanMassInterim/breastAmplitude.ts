import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { AutoMovieHumanReferenceOutlines } from "../../../generation/AutoMovieHumanReferenceOutlines";

export function breastAmplitude(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): number {
  if (measures.sex !== AutoMovieHumanSex.Female) return 0;
  return (
    AutoMovieHumanReferenceOutlines.BREAST_FOOTPRINT.values.amplitude *
    measures.stature *
    scale
  );
}

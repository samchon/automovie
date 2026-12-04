import type { IAutoMovieHumanBodyFrame, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import { AutoMovieHumanBodyPlaces } from "../../../generation/AutoMovieHumanBodyPlaces";

export function create(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): IAutoMovieHumanBodyFrame.IOutput {
  return {
    cervicale: AutoMovieHumanBodyPlaces.cervicale(measures) * scale,
    perineum: AutoMovieHumanBodyPlaces.perineum(measures) * scale,
  };
}

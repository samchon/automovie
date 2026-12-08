import type {
  IAutoMovieHumanBodyFrame,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { humanBodyPlacesCervicale } from "../../body-anatomy/body-places/humanBodyPlacesCervicale";
import { humanBodyPlacesPerineum } from "../../body-anatomy/body-places/humanBodyPlacesPerineum";

/** Apply the original aggregate priors in world mm, then the publication scale. */
export function humanBodyFrameCreate(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): IAutoMovieHumanBodyFrame.IOutput {
  return {
    cervicale: humanBodyPlacesCervicale(measures) * scale,
    perineum: humanBodyPlacesPerineum(measures) * scale,
  };
}

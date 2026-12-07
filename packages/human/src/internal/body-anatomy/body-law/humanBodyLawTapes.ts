import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../body-anatomy/humanBodyAnatomyResolve";
import { humanBodyLawSlider } from "./humanBodyLawSlider";
import { humanBodyLawStatureOf } from "./humanBodyLawStatureOf";

/**
 * The person's leg tapes in calibration millimetres: the world tape over the
 * stature scale the generator applies afterwards. An unknown tape or height
 * takes its default from `AutoMovieHumanBodyAnatomy.resolve`, an unknown slider
 * its neutral (AutoMovieHumanBodyLaw.slider).
 */
export function humanBodyLawTapes(
  params: IAutoMovieHumanParameters,
  stature: number,
): IAutoMovieHumanLegConstruction.IInputs {
  const scale: number = stature / humanBodyLawStatureOf(params);
  const measures: IAutoMovieHumanBodyMeasures =
    humanBodyAnatomyResolve(params);
  function free(name: "fat" | "muscularity" | "masculineFeminine"): number {
    return humanBodyLawSlider(params, name);
  }
  return {
    calf: measures.calfCircumference * scale,
    knee: measures.kneeCircumference * scale,
    thigh: measures.thighCircumference * scale,
    hip: measures.hipCircumference * scale,
    sex: free("masculineFeminine"),
    fat: free("fat"),
    muscularity: free("muscularity"),
    scale,
    furrow: measures.glutealFurrowHeight * scale,
  };
}

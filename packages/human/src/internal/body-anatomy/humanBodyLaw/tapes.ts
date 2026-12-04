import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanLegConstruction, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";

import { slider } from "./slider";
import { statureOf } from "./statureOf";

/*
 * The person's leg tapes in calibration millimetres: the world tape over the
 * stature scale the generator applies afterwards. An unknown tape or height
 * takes its default from `AutoMovieHumanBodyAnatomy.resolve`, an unknown slider
 * its neutral (AutoMovieHumanBodyLaw.slider).
 */
export function tapes(
  params: IAutoMovieHumanParameters,
  stature: number,
): IAutoMovieHumanLegConstruction.IInputs {
  const scale: number = stature / statureOf(params);
  const measures: IAutoMovieHumanBodyMeasures =
    AutoMovieHumanBodyAnatomy.resolve(params);
  function free(name: "fat" | "muscularity" | "masculineFeminine"): number {
    return slider(params, name);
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

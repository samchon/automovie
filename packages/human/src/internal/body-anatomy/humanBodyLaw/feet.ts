import type { IAutoMovieHumanFootConstruction, IAutoMovieHumanFootFrame, IAutoMovieHumanLegConstruction, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanFootConstruction } from "../../../generation/AutoMovieHumanFootConstruction";

import { statureOf } from "./statureOf";
import type { FootGiven } from "./FootGiven";

/*
 * The person's foot dimensions in calibration millimetres. A side without
 * measures takes what the body's own inputs expect.
 */
export function feet(
  params: IAutoMovieHumanParameters,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): IAutoMovieHumanFootConstruction.IInputs {
  const expected: IAutoMovieHumanFootFrame.IDimensions =
    AutoMovieHumanFootConstruction.expected(
      statureOf(params),
      inputs.sex,
      inputs.scale,
    );
  function side(given: FootGiven): IAutoMovieHumanFootFrame.IDimensions {
    return given === undefined
      ? expected
      : {
          length: given.footLength * inputs.scale,
          breadth: given.footBreadth * inputs.scale,
          ankle: given.ankleHeight * inputs.scale,
        };
  }
  return {
    left: side(params.extremities?.feet?.left),
    right: side(params.extremities?.feet?.right),
    fat: inputs.fat,
    muscularity: inputs.muscularity,
    scale: inputs.scale,
  };
}

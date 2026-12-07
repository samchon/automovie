import type {
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanFootConstructionExpected } from "../../foot/foot-construction/humanFootConstructionExpected";
import type { HumanBodyLawFootGiven } from "./HumanBodyLawFootGiven";
import { humanBodyLawStatureOf } from "./humanBodyLawStatureOf";

/**
 * The person's foot dimensions in calibration millimetres. A side without
 * measures takes what the body's own inputs expect.
 */
export function humanBodyLawFeet(
  params: IAutoMovieHumanParameters,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): IAutoMovieHumanFootConstruction.IInputs {
  const expected: IAutoMovieHumanFootFrame.IDimensions =
    humanFootConstructionExpected(
      humanBodyLawStatureOf(params),
      inputs.sex,
      inputs.scale,
    );
  function side(given: HumanBodyLawFootGiven): IAutoMovieHumanFootFrame.IDimensions {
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

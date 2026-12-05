import type { IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

/** Identity transform. */
export const HUMAN_ARM_CURVE_SPEC_IDENTITY: IAutoMovieHumanArmCurveSpec.ITransform = {
  origin: [0, 0, 0],
  axes: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
};

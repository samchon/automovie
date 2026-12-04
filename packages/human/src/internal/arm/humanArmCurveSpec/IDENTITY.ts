import type { IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

export const IDENTITY: IAutoMovieHumanArmCurveSpec.ITransform = {
  origin: [0, 0, 0],
  axes: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
};

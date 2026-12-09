import type { IAutoMovieHumanNailPlate } from "@automovie/interface";

import type { IHumanNailPlateParams } from "./IHumanNailPlateParams";

/**
 * Compute parabolic dorsal nail-plate dimensions from distal phalanx length
 * and section breadth under injectable dimensionless proportion parameters.
 *
 * Mathematical basis (`Derived` scaling, `ESTIMATE` shares):
 * - `length = lengthShare * phalanx`, `width = widthShare * breadth`,
 *   `sag = sagShare * width`, `lift = liftShare * length`.
 */
export function humanNailPlateSizeWithParams(
  input: IAutoMovieHumanNailPlate.IInput,
  params: IHumanNailPlateParams,
): IAutoMovieHumanNailPlate.ISize {
  if (input.phalanx <= 0 || input.width <= 0)
    throw new Error(
      "nail plate size requires positive phalanx length and section width",
    );
  if (params.lengthShare <= 0 || params.widthShare <= 0)
    throw new Error(
      "nail plate size requires positive lengthShare and widthShare",
    );
  if (params.sagShare < 0 || params.liftShare < 0)
    throw new Error(
      "nail plate size requires non-negative sagShare and liftShare",
    );

  const length: number = params.lengthShare * input.phalanx;
  const width: number = params.widthShare * input.width;
  return {
    length,
    width,
    sag: params.sagShare * width,
    lift: params.liftShare * length,
  };
}

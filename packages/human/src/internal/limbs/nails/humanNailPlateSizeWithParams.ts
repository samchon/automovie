import type { IAutoMovieHumanNailPlate } from "@automovie/interface";

import type { IHumanNailPlateParams } from "./IHumanNailPlateParams";
import type { IHumanNailRootMeasurement } from "./IHumanNailRootMeasurement";

/**
 * Compute parabolic dorsal nail-plate dimensions from distal phalanx length
 * and section breadth under injectable dimensionless proportion parameters.
 *
 * Mathematical basis (`Derived` scaling, `ESTIMATE` shares):
 * - `length = lengthShare * phalanx`, `width = widthShare * breadth`,
 *   `sag = sagShare * width`, `lift = liftShare * length`.
 */
export function humanNailPlateSizeWithParams(
  input: IAutoMovieHumanNailPlate.IInput | IHumanNailRootMeasurement,
  params: IHumanNailPlateParams,
): IAutoMovieHumanNailPlate.ISize {
  if (!(input.phalanx > 0 && Number.isFinite(input.phalanx)))
    throw new Error("nail plate size requires positive finite phalanx length");
  if (!(params.lengthShare > 0 && params.widthShare > 0))
    throw new Error(
      "nail plate size requires positive lengthShare and widthShare",
    );
  if (!(params.sagShare >= 0 && params.liftShare >= 0))
    throw new Error(
      "nail plate size requires non-negative sagShare and liftShare",
    );

  const length: number = params.lengthShare * input.phalanx;
  if (!(length > 0 && Number.isFinite(length)))
    throw new Error("nail plate length must be positive and finite");
  const breadth: number = typeof input.width === "number"
    ? input.width
    : input.width(length);
  const width: number = params.widthShare * breadth;
  if (!(width > 0 && Number.isFinite(width)))
    throw new Error("nail plate width must be positive and finite");
  const sag: number = params.sagShare * width;
  const lift: number = params.liftShare * length;
  if (!Number.isFinite(sag) || !Number.isFinite(lift))
    throw new Error("nail plate sag and lift must be finite");
  return { length, width, sag, lift };
}

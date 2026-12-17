import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarWheelStation } from "./ICarWheelStation";
import { carWheelOffset } from "./carWheelOffset";

/** Position one spin axis at signed half-track, tyre radius and signed half-wheelbase. */
export function carWheelCentre(
  d: ICarBodyLayout["d"],
  station: ICarWheelStation,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.create(
    carWheelOffset(d, station),
    d.wheelDiameter! / 2,
    station.steer === null ? -d.wheelbase! / 2 : d.wheelbase! / 2,
  );
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarWheelFacts } from "./ICarWheelFacts";
import type { ICarWheelStation } from "./ICarWheelStation";
import { carWheelCentre } from "./carWheelCentre";

/** Place one spin axis once per admitted draw. Callers must not mutate the result. */
export function demandCarWheelCentre(
  d: ICarBodyLayout["d"],
  facts: ICarWheelFacts,
  station: ICarWheelStation,
): IAutoMovieVector3 {
  const { name } = station;
  let centre: IAutoMovieVector3 | undefined = facts.centres?.[name];
  if (centre === undefined) {
    centre = carWheelCentre(d, station);
    facts.centres = { ...facts.centres, [name]: centre };
  }
  return centre;
}

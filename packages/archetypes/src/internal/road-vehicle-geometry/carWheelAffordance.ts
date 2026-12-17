import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_WHEEL_SUSPENSIONS } from "./CAR_WHEEL_SUSPENSIONS";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarWheelStation } from "./ICarWheelStation";
import { ackermannCarRecipe } from "./ackermannCarRecipe";
import { carSteeringRows } from "./carSteeringRows";
import { carWheelSite } from "./carWheelSite";

/** Add travel, carried parts and steering coupling to a road-wheel site. */
export function carWheelAffordance(
  d: ICarBodyLayout["d"],
  station: ICarWheelStation,
  centre: IAutoMovieVector3,
  id: AutoMovieArchetypeCar.Affordance,
  rows?: IAutoMovieAffordanceCoupling.IPoint[],
): IAutoMovieAffordance<AutoMovieArchetypeCar.Affordance> {
  const { name, steer } = station;
  const suspension: typeof CAR_WHEEL_SUSPENSIONS[typeof name] = CAR_WHEEL_SUSPENSIONS[name];
  const site: ReturnType<typeof carWheelSite> = carWheelSite(
    station,
    centre,
    id,
  );
  if (id === suspension)
    return {
      ...site,
      travel: d.bumpTravel!,
      reverse: d.droopTravel!,
    };
  if (id === steer)
    return {
      ...site,
      travel: ackermannCarRecipe(
        (d.lockTurns! * 180) / d.steeringRatio!, d.wheelbase!, Math.abs(centre.x),
      ),
      rides: suspension,
      follows: {
        type: "table",
        id: "wheel",
        table: rows ?? carSteeringRows(d, centre.x),
      },
    };
  return {
    ...site,
    travel: 360,
    parts: [`wheel-${name}`, `hub-${name}`],
    rides: steer ?? suspension,
  };
}

import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_WHEEL_SPINS } from "./CAR_WHEEL_SPINS";
import { CAR_WHEEL_STATIONS } from "./CAR_WHEEL_STATIONS";
import { CAR_WHEEL_SUSPENSIONS } from "./CAR_WHEEL_SUSPENSIONS";
import type { ICarWheelStation } from "./ICarWheelStation";

/**
 * Each road wheel with its contacts in publication order: suspension, front
 * steering, then spin. The model writer and selective reads share this source.
 */
export const CAR_WHEEL_SOURCE: readonly {
  readonly station: ICarWheelStation;
  readonly contacts: readonly AutoMovieArchetypeCar.Affordance[];
}[] = CAR_WHEEL_STATIONS.map((station) => ({
  station,
  contacts: station.steer === null
    ? [CAR_WHEEL_SUSPENSIONS[station.name], CAR_WHEEL_SPINS[station.name]]
    : [
        CAR_WHEEL_SUSPENSIONS[station.name],
        station.steer,
        CAR_WHEEL_SPINS[station.name],
      ],
}));

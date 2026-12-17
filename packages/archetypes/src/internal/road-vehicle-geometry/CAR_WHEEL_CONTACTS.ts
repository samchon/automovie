import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { ICarWheelStation } from "./ICarWheelStation";

/** The station declaring each road-wheel contact in the shared wheel source. */
export const CAR_WHEEL_CONTACTS: ReadonlyMap<AutoMovieArchetypeCar.Affordance, ICarWheelStation> = new Map(
  CAR_WHEEL_SOURCE.flatMap(({ station, contacts }) =>
    contacts.map((id) => [id, station] as const),
  ),
);

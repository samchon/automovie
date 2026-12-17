import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_DOOR_ROLES } from "./CAR_DOOR_ROLES";
import type { ICarDoorStation } from "./ICarDoorStation";

/** Bind each hinge and handle to its local door declaration. */
export const CAR_DOOR_CONTACTS: ReadonlyMap<AutoMovieArchetypeCar.Affordance, ICarDoorStation["role"]> =
  new Map(
    CAR_DOOR_ROLES.flatMap((role) => [
      [`${role}Door`, role] as const,
      [`${role}DoorHandle`, role] as const,
    ]),
  );

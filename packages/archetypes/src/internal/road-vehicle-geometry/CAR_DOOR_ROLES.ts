import type { ICarDoorStation } from "./ICarDoorStation";

/** Hinged cabin doors in publication order. Vans use only the front pair. */
export const CAR_DOOR_ROLES: readonly ICarDoorStation["role"][] = [
  "driver",
  "passenger",
  "rearLeft",
  "rearRight",
];

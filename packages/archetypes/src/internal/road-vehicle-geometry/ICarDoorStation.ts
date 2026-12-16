import type { CAR_DOOR_PARTS } from "./CAR_DOOR_PARTS";

/** One hinged cabin door in car space. Both longitudinal stations are in metres. */
export interface ICarDoorStation {
  readonly role: keyof typeof CAR_DOOR_PARTS;
  readonly sign: number;
  readonly hinge: number;
  readonly end: number;
  readonly pillar: boolean;
}

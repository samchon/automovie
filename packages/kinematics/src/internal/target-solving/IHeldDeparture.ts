import type { IMoving } from "../frame-moving/IMoving";

/** Velocity of a released root that its grip must match. */
export interface IHeldDeparture {
  readonly body: number;
  readonly carrier: number;
  readonly relation: number;
  readonly velocity: IMoving["velocity"];
}

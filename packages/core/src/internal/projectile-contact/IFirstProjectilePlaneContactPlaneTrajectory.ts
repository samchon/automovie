import type { IFirstProjectilePlaneContactPlaneVector } from "./IFirstProjectilePlaneContactPlaneVector";

export interface IFirstProjectilePlaneContactPlaneTrajectory {
  readonly origin: IFirstProjectilePlaneContactPlaneVector;
  readonly velocity: IFirstProjectilePlaneContactPlaneVector;
  readonly gravity: IFirstProjectilePlaneContactPlaneVector;
}

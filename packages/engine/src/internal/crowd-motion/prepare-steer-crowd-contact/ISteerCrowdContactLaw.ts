import type { SteerCrowdContactAcceleration } from "./SteerCrowdContactAcceleration";

/** The effective desired speed and the optional overlap response. */
export interface ISteerCrowdContactLaw {
  speed: number;
  acceleration?: SteerCrowdContactAcceleration;
}

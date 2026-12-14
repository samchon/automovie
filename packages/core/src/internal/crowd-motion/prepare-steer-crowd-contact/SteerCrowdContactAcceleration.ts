import type { ISteerCrowdContactAcceleration } from "./ISteerCrowdContactAcceleration";

/** Acceleration from an overlap and the velocity relative to the other body. */
export type SteerCrowdContactAcceleration = (
  depth: number,
  nx: number,
  nz: number,
  ux: number,
  uz: number,
) => ISteerCrowdContactAcceleration;

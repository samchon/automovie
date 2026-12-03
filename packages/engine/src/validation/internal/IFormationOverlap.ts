import type { IFormationOverlapPlacement } from "./IFormationOverlapPlacement";

/** Two formation members closer than their clearance at one time. */
export interface IFormationOverlap {
  time: number;
  left: IFormationOverlapPlacement;
  right: IFormationOverlapPlacement;
  apart: number;
  clearance: number;
}

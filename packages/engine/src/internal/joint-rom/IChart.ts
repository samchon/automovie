import type { ISwivelReadingCone } from "../kinematics/swivel-readings/ISwivelReadingCone";
import type { IReading } from "./IReading";
import type { IRefused } from "./IRefused";

/*
 * One chart's refused arcs of a reading and its cone.
 */
export type IChart = (
  reading: IReading,
  cone: ISwivelReadingCone | null,
) => IRefused;

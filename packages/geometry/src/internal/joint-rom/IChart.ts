import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import type { IReading } from "./IReading";
import type { IRefused } from "./IRefused";

/*
 * One chart's refused arcs of a reading and its cone.
 */
export type IChart = (
  reading: IReading,
  cone: ISwivelReadingCone | null,
) => IRefused;

type ISwivelReadingCone = AutoMovieGeometryKinematicsOperations.ISwivelReadingCone;

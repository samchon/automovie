import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
type ISwivelJointRead = AutoMovieGeometryKinematicsOperations.ISwivelJointRead;
type SwivelReadingAxis = AutoMovieGeometryKinematicsOperations.SwivelReadingAxis;

/*
 * A joint's three angles as the swivel reads them (`AutoMovieGeometrySwivelJointReadings.prepareOf`).
 */
export type ISwivelReading = Record<
  SwivelReadingAxis,
  ISwivelJointRead
>;

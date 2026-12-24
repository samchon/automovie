import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
/*
 * A joint's three angles as the swivel reads them (`AutoMovieGeometrySwivelJointReadings.prepareOf`).
 */
export type IReading = Record<SwivelReadingAxis, ISwivelJointRead>;
type ISwivelJointRead = AutoMovieGeometryKinematicsOperations.ISwivelJointRead;

type SwivelReadingAxis = AutoMovieGeometryKinematicsOperations.SwivelReadingAxis;

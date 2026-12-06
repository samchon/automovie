
import type { SwivelReadingAxis } from "../kinematics/swivel-readings/SwivelReadingAxis";
import type { ISwivelJointRead } from "../kinematics/swivel-readings/ISwivelJointRead";

/*
 * A joint's three angles as the swivel reads them (`AutoMovieEngineSwivelJointReadings.prepareOf`).
 */
export type ISwivelReading = Record<
  SwivelReadingAxis,
  ISwivelJointRead
>;

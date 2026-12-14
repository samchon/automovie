import type { ISwivelJointRead } from "../kinematics/swivel-readings/ISwivelJointRead";
import type { SwivelReadingAxis } from "../kinematics/swivel-readings/SwivelReadingAxis";

/*
 * A joint's three angles as the swivel reads them (`AutoMovieCoreSwivelJointReadings.prepareOf`).
 */
export type ISwivelReading = Record<
  SwivelReadingAxis,
  ISwivelJointRead
>;

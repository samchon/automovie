import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
type SwivelReadingAxis = AutoMovieGeometryKinematicsOperations.SwivelReadingAxis;
const swivelReadingRig = AutoMovieGeometryKinematicsOperations.swivelReadingRig;

/*
 * One axis's interval in the rig's degrees.
 */
export interface ISwivelRange {
  axis: SwivelReadingAxis;
  rig: ReturnType<typeof swivelReadingRig>;
}

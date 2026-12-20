import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
type IPoseCompositionTables = SharedKinematics.IPoseCompositionTables;

/** A bound ancestor closure and the compact slot of each selected rig row. */
export interface IPoseFrameSelection {
  tables: IPoseCompositionTables;
  slots: Int32Array;
}

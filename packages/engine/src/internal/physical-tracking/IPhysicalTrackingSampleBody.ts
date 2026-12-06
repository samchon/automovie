import type { IPhysicalTrackingSampleJoint } from "./IPhysicalTrackingSampleJoint";
import type { IPhysicalTrackingSampleSegment } from "./IPhysicalTrackingSampleSegment";

/** A body's prepared joints and authored targets for error sampling. */
export interface IPhysicalTrackingSampleBody {
  id: string;
  joints: IPhysicalTrackingSampleJoint[];
  targets: IPhysicalTrackingSampleSegment[][];
}

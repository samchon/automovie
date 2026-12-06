import type { IPhysicalContactTrackingBody } from "./IPhysicalContactTrackingBody";
import type { TrackPhysicalCoupledTargetsTarget } from "./TrackPhysicalCoupledTargetsTarget";

export interface ICoupledTargetStepMember extends IPhysicalContactTrackingBody {
  target: TrackPhysicalCoupledTargetsTarget;
}

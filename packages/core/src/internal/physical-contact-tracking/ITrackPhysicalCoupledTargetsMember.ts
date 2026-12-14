import type { IPhysicalContactTargetSeed } from "../physical-contact-targets/IPhysicalContactTargetSeed";
import type { ICoupledTargetStepMember } from "./ICoupledTargetStepMember";
import type { TrackPhysicalCoupledTargetsBody } from "./TrackPhysicalCoupledTargetsBody";
import type { TrackPhysicalCoupledTargetsTarget } from "./TrackPhysicalCoupledTargetsTarget";

export interface ITrackPhysicalCoupledTargetsMember {
  body: TrackPhysicalCoupledTargetsBody;
  prepared: ICoupledTargetStepMember;
  target: TrackPhysicalCoupledTargetsTarget;
  revision: number;
  seed: IPhysicalContactTargetSeed;
}

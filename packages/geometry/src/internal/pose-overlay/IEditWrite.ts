import type { IPreparedRigJoint } from "../kinematics/forward-kinematics/IPreparedRigJoint";

export interface IEditWrite {
  readonly joint: IPreparedRigJoint;
  readonly index: number;
}


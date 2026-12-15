import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type { ICoupledTargetStepMember } from "./ICoupledTargetStepMember";
import type { prepareFitPhysicalCoupledTargetGroup } from "./prepareFitPhysicalCoupledTargetGroup";

/**
 * A body's admitted group at one output step.
 */
export interface ICoupledTargetSlot {
  group: IAutoMovieCorePhysicalBinding.ICoupledTargetGroup;
  /**
   * The group's position in the step's schedule.
   */
  position: number;
  time: number;
  /**
   * Its members and their readers in group order.
   */
  members: readonly ICoupledTargetStepMember[];
  /**
   * The fit of the group, prepared for its interval.
   */
  fit: ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>;
}

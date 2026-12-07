import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import type { prepareFitPhysicalCoupledTargetGroup } from "./prepareFitPhysicalCoupledTargetGroup";
import type { ICoupledTargetStepMember } from "./ICoupledTargetStepMember";

/**
 * A body's admitted group at one output step.
 */
export interface ICoupledTargetSlot {
  group: IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup;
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

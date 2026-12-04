import * as QuadrupedLimb from "../../quadruped-anatomy/QuadrupedLimb";

/*
 * One limb's terminal support for the ride pose (`QuadrupedRidePose`): its
 * exact oriented chain solver and the height of its endpoint above the terminal
 * primitive's lowest surface, for any terminal orientation and support plane.
 */
/**
 * One admitted terminal primitive and its exact fixed-orientation sole
 * offset.
 */
export interface IEnd {
  /*
   * Chain with its terminal direction constrained by a pose goal.
   */
  solver: QuadrupedLimb.IOriented;
  /*
   * Endpoint height above the terminal primitive's lowest surface, metres.
   */
  clearance: number;
}

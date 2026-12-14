import type { PhysicalCoupledTargetScheduleBody } from "./PhysicalCoupledTargetScheduleBody";

/**
 * A step's group as its members declare it, in the bodies' order.
 */
export interface IPhysicalCoupledTargetScheduleDeclaredGroup {
  label: string;
  bodies: PhysicalCoupledTargetScheduleBody[];
}

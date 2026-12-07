
import type { SwivelReadingAxis } from "../kinematics/swivel-readings/SwivelReadingAxis";
import type { swivelReadingRig } from "../kinematics/swivel-readings/swivelReadingRig";

/*
 * One axis's interval in the rig's degrees.
 */
export interface ISwivelRange {
  axis: SwivelReadingAxis;
  rig: ReturnType<typeof swivelReadingRig>;
}

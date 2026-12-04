import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";
import { moveLoad } from "./moveLoad";

/**
 * Pick up, carry and place a payload using authored robot joint keys.
 *
 * Stage the gripper against the load by the approach's end. Each group of
 * joint moves ends together at rest. The load keeps its grip-time offset
 * until release, then holds its release pose as the arm retracts. Supply
 * reachable joint keys, jaw motion, and clearance at the two supports.
 *
 * @param props The arm, holder, load and ordered phases.
 * @returns The arm and load plans or the first articulation refusal.
 * @throws {Error} For a phase of nonpositive duration, an inadmissible arm
 *   rig or a holder absent from that rig.
 */
export function pickAndPlace<Machine extends string, Load extends string>(
  props: AutoMovieMotionMachine.IHandling<Machine, Load>,
): AutoMovieMotionMachine.IHandlingResult<Machine, Load> {
  return moveLoad(props);
}

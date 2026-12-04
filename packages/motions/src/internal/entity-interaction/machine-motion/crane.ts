import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";
import { moveLoad } from "./moveLoad";

/**
 * Lift, transfer and set down a load on a crane's authored route.
 *
 * Give the carry its lift, traverse and lowering keys in order. Stage the
 * hook on the load at the approach end and use the rig for reeving and
 * follower joints. The load is rigidly held at the hook through the carry.
 *
 * @param props The placed crane, hook link, load and movement keys.
 * @returns The crane and load plans or the first articulation refusal.
 * @throws {Error} For a phase of nonpositive duration, an inadmissible crane
 *   rig or a hook absent from that rig.
 */
export function crane<Machine extends string, Load extends string>(
  props: AutoMovieMotionMachine.IHandling<Machine, Load>,
): AutoMovieMotionMachine.IHandlingResult<Machine, Load> {
  return moveLoad(props);
}

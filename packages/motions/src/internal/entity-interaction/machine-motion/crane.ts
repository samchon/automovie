import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";
import { moveLoad } from "./moveLoad";

/**
 * Lift, transfer and set down a load on a crane's authored route.
 *
 * @throws {Error} For a phase of nonpositive duration, an inadmissible crane
 *   rig or a hook absent from that rig.
 */
export function crane<Machine extends string, Load extends string>(
  props: AutoMovieMotionMachine.IHandling<Machine, Load>,
): AutoMovieMotionMachine.IHandlingResult<Machine, Load> {
  return moveLoad(props);
}

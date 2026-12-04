import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";
import { moveLoad } from "./moveLoad";

/**
 * Pick up, carry and place a payload using authored robot joint keys.
 *
 * @throws {Error} For a phase of nonpositive duration, an inadmissible arm
 *   rig or a holder absent from that rig.
 */
export function pickAndPlace<Machine extends string, Load extends string>(
  props: AutoMovieMotionMachine.IHandling<Machine, Load>,
): AutoMovieMotionMachine.IHandlingResult<Machine, Load> {
  return moveLoad(props);
}

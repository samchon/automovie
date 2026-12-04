import type { IAutoMovieMotionHumanForce } from "@automovie/interface";
import { AutoMovieEngineGravity } from "@automovie/engine";

/**
 * How far a resisting partner's centre of pressure moves toward a pull.
 *
 * The shift is the pull's moment at grip height over the weight, `F h / (M
 * g)`, by static moment balance.
 *
 * Use it to check whether a partner can resist a pull before stating
 * `respond`'s outcome. Refusals: none. Skill and seed change nothing.
 *
 * @param props The partner's mass, the pull, the grip's height, the base's
 *   extent along the pull and the gravity.
 * @returns Metres toward the pull, or null when the shift passes the base's
 *   extent, where no counter-lean resists.
 */
export function readHumanForceResistedOffset(
  props: IAutoMovieMotionHumanForce.IResistedProps,
): number | null {
  const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
  const shift: number = (props.force * props.height) / (props.mass * gravity);
  return shift <= props.edge ? shift : null;
}

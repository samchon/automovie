import type { IAutoMovieMotionHumanForce } from "@automovie/interface";
import { AutoMovieEngineGravity } from "@automovie/engine";

/** How far a resisting partner's centre of pressure moves toward a pull. */
export function readHumanForceResistedOffset(
  props: IAutoMovieMotionHumanForce.IResistedProps,
): number | null {
  const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
  const shift: number = (props.force * props.height) / (props.mass * gravity);
  return shift <= props.edge ? shift : null;
}

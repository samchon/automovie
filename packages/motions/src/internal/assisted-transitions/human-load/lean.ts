import type { IAutoMovieMotionHumanLoad } from "@automovie/interface";

/**
 * The backward lean that balances a carried load, degrees about the base,
 * positive forward; null when the load's moment exceeds the body's own at a
 * right angle, which no lean balances.
 * Parameter props: The body's mass and centre height, and the load's mass and its
 * distance ahead of the centre.
 * Returns: Degrees, or null.
 */
export function lean(
  props: IAutoMovieMotionHumanLoad.ILeanProps,
): number | null {
  const ratio: number =
    (props.load * props.ahead) / (props.mass * props.height);
  if (Math.abs(ratio) > 1) return null;
  return (-Math.asin(ratio) * 180) / Math.PI;
}

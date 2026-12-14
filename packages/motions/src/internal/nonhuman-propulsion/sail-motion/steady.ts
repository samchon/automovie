import { AutoMovieCoreMotionSail } from "@automovie/core";

/**
 * Prepare the speed, leeway, heel and sail trim on one heading.
 *
 * @see {@link https://github.com/hrosailing/hrosailing/blob/c5ac7569070663f701f83b9c7d09eafa81a4f541/hrosailing/core/computing.py#L77 | hrosailing, true-to-apparent wind conversion}
 */
export function steady(
  props: AutoMovieCoreMotionSail.ISail,
): ReturnType<typeof AutoMovieCoreMotionSail.steady> {
  return AutoMovieCoreMotionSail.steady(props);
}

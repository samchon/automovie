import type { AutoMovieMotionFlock } from "../../../primitives/entity/animal/AutoMovieMotionFlock";
import { plan } from "./plan";

/**
 * Swim a school between an authored bottom and water surface.
 *
 * Supply the two heights in ascending order and start the fish between them.
 * The fish keep their alignment zone. To stage an approaching predator, add
 * its moving sphere with a `fear` distance to `obstacles`.
 *
 * @returns World frame plans in fish order, or the flock's refusal.
 * @see {@link https://doi.org/10.1006/jtbi.2002.3065 | Couzin et al. (2002), school interaction zones}
 */
export function school(
  props: AutoMovieMotionFlock.ISchool,
): AutoMovieMotionFlock.IResult {
  const { bottom, surface, ...flock }: AutoMovieMotionFlock.ISchool = props;
  return plan({ ...flock, floor: bottom, ceiling: surface });
}

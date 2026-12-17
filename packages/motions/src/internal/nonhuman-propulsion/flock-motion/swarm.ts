import type { AutoMovieMotionFlock } from "../../../primitives/entity/animal/AutoMovieMotionFlock";
import { plan } from "./plan";

/**
 * Swarm insects around one another or an authored moving attractor.
 *
 * Collapsing the alignment zone lets individuals steer toward neighbours
 * beyond repulsion without first matching their headings. Use `goal` to
 * carry the swarm through the set and `noise` to vary individual headings.
 *
 * @returns World frame plans in insect order, or the flock's refusal.
 * @see {@link https://doi.org/10.1006/jtbi.2002.3065 | Couzin et al. (2002), swarm regime}
 */
export function swarm(
  props: AutoMovieMotionFlock.ISwarm,
): AutoMovieMotionFlock.IResult {
  return plan({ ...props, orientation: props.repulsion });
}

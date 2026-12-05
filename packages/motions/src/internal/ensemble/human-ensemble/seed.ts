import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import { stream as humanAttributeStream } from "../human-attribute/stream";

/**
 * A member-keyed seed for something the production draws per member: its
 * musket, its horse's tempo. The same for the same member and name, and
 * unchanged by adding members.
 * Parameter ensemble: The ensemble.
 * Parameter index: The member.
 * Parameter name: What the seed is for.
 * Returns: A whole number in [0, 2^32).
 */
export function seed(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  index: number,
  name: string,
): number {
  return humanAttributeStream(
    ensemble.input.seed,
    ensemble.input.id,
    index,
    `seed:${name}`,
  ).uint32(0);
}

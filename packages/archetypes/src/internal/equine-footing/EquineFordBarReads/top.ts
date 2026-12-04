import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import * as QuadrupedBarrel from "../../quadruped-anatomy/QuadrupedBarrel";

/**
 * The highest surface of the trunk's barrel, metres in its model.
 */
export function top(
  model: Pick<AutoMovieArchetype, "archetype" | "record" | "parts">,
): number {
  const barrel: QuadrupedBarrel.IBar = QuadrupedBarrel.posed(model, "trunk");
  // The oval capsule's support upward: the axis's rise and its half-ellipsoid's upward reach.
  const lateral: number = QuadrupedBarrel.lateral(barrel).y;
  return (
    Math.max(barrel.from.y, barrel.to.y) +
    Math.sqrt(
      barrel.section.halfWidth ** 2 * lateral * lateral +
        barrel.section.halfDepth ** 2 * (1 - lateral * lateral),
    )
  );
}

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IQuadrupedBarrelBar } from "../quadruped-anatomy/IQuadrupedBarrelBar";
import { lateralQuadrupedBarrel } from "../quadruped-anatomy/lateralQuadrupedBarrel";
import { posedQuadrupedBarrel } from "../quadruped-anatomy/posedQuadrupedBarrel";

/**
 * The highest surface of the trunk's barrel, metres in its model.
 */
export function topEquineFordBarReads(
  model: Pick<AutoMovieArchetype, "archetype" | "record" | "parts">,
): number {
  const barrel: IQuadrupedBarrelBar = posedQuadrupedBarrel(model, "trunk");
  // The oval capsule's support upward: the axis's rise and its half-ellipsoid's upward reach.
  const lateral: number = lateralQuadrupedBarrel(barrel).y;
  return (
    Math.max(barrel.from.y, barrel.to.y) +
    Math.sqrt(
      barrel.section.halfWidth ** 2 * lateral * lateral +
        barrel.section.halfDepth ** 2 * (1 - lateral * lateral),
    )
  );
}

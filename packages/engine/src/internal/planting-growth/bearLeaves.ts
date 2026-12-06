import type {
  IAutoMoviePlantingFoliage,
  IAutoMoviePlantingLeaf,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { plantingYaw } from "../planting-arrangement/plantingYaw";
import { SALT_LEAF_ROLL } from "../planting-salts/SALT_LEAF_ROLL";
import { SALT_LEAF_SCALE } from "../planting-salts/SALT_LEAF_SCALE";
import { multiply } from "../rotation/quaternion/multiply";
import type { IBearLeavesProps } from "./IBearLeavesProps";
import { jitter } from "./jitter";
import { shortestArcFromUp } from "./shortestArcFromUp";

/**
 * Leaves borne by one derived branch, in stable index order.
 *
 * The declared leaf cap is enforced **while** blades are emitted rather than
 * once the whole structure is derived. A density is leaves per metre and is
 * deliberately not capped — a moss is not a wrong plant — so a branch can ask
 * for more blades than the recipe allows, and a cap only checked afterwards
 * would be a cap the machine has to exhaust itself reaching.
 */
export function bearLeaves(props: IBearLeavesProps): IAutoMoviePlantingLeaf[] {
  const foliage: IAutoMoviePlantingFoliage | null = props.domain.foliage;
  if (foliage === null || props.level < foliage.minLevel) return [];
  const count: number = Math.floor(foliage.density * props.length);
  const align: IAutoMovieQuaternion = shortestArcFromUp(props.axis);
  const leaves: IAutoMoviePlantingLeaf[] = [];
  for (let index: number = 0; index < count; ++index) {
    if (index >= props.room)
      throw new Error(
        `planting "${props.domain.id}" exceeded its declared cap of ${props.domain.budget.maxLeaves} leaves`,
      );
    const along: number = ((index + 0.5) / count) * props.length;
    const roll: IAutoMovieQuaternion = plantingYaw(
      seededValue(
        props.domain.seed,
        props.key,
        SALT_LEAF_ROLL,
        index,
      ),
      foliage.rollJitter,
    );
    const factor: number = jitter(
      props.domain.seed,
      props.key,
      SALT_LEAF_SCALE,
      foliage.scaleJitter,
      index,
    );
    leaves.push({
      id: `${props.branch}:leaf#${index}`,
      branch: props.branch,
      translation: {
        x: props.base.x + props.axis.x * along,
        y: props.base.y + props.axis.y * along,
        z: props.base.z + props.axis.z * along,
      },
      // Roll first in the leaf's own frame, then align that frame's `+y` to the
      // branch: composing the other way would spin the blade about world `+y`
      // and a drooping branch would carry a fan of leaves in the wrong plane.
      rotation: multiply(align, roll),
      scale: {
        x: foliage.size.x * factor,
        y: foliage.size.y * factor,
        z: foliage.size.z * factor,
      },
    });
  }
  return leaves;
}

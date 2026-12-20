import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRotationOperations } from "../../operations/AutoMovieGeometryRotationOperations";
import type {
  IAutoMoviePlantingFoliage,
  IAutoMoviePlantingLeaf,
  IAutoMoviePlantingLeafAttachment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { plantingYaw } from "../planting-arrangement/plantingYaw";
import { SALT_LEAF_ROLL } from "../planting-salts/SALT_LEAF_ROLL";
import { SALT_LEAF_SCALE } from "../planting-salts/SALT_LEAF_SCALE";

import type { IBearLeavesProps } from "./IBearLeavesProps";
import { jitter } from "./jitter";
import { shortestArcFromUp } from "./shortestArcFromUp";
import { taperAt } from "./taperAt";

const seededValue = AutoMovieGeometryMath.seededValue;
const axisAngle = AutoMovieGeometryRotationOperations.axisAngle;
const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

/**
 * Leaves borne by one derived branch, in stable index order.
 *
 * The declared leaf cap is enforced **while** blades are emitted rather than
 * once the whole structure is derived. A density is leaves per metre and is
 * deliberately not capped — a moss is not a wrong plant — so a branch can ask
 * for more blades than the recipe allows, and a cap only checked afterwards
 * would be a cap the machine has to exhaust itself reaching.
 *
 * An attached leaf turns about its twig, stands off the twig's surface and
 * leans by the insertion angle, its +x square to the twig: the frame
 * ProcThreeTree records for a leaf, from its base, its direction and its side
 * (68fe2ed, `src/leaf-transforms.js`, `leafRecorder`).
 */
export function bearLeaves(props: IBearLeavesProps): IAutoMoviePlantingLeaf[] {
  const foliage: IAutoMoviePlantingFoliage | null = props.domain.foliage;
  if (foliage === null || props.level < foliage.minLevel) return [];
  const count: number = Math.floor(foliage.density * props.length);
  const align: IAutoMovieQuaternion = shortestArcFromUp(props.axis);
  const attachment: IAutoMoviePlantingLeafAttachment | undefined = foliage.attachment;
  const lean: IAutoMovieQuaternion | null =
    attachment === undefined ? null : axisAngle({ x: 1, y: 0, z: 0 }, -attachment.insertionDeg);
  const leaves: IAutoMoviePlantingLeaf[] = [];
  for (let index: number = 0; index < count; ++index) {
    if (index >= props.room)
      throw new Error(
        `planting "${props.domain.id}" exceeded its declared cap of ${props.domain.budget.maxLeaves} leaves`,
      );
    const share: number = (index + 0.5) / count;
    const along: number = share * props.length;
    const roll: IAutoMovieQuaternion = plantingYaw(
      seededValue(props.domain.seed, props.key, SALT_LEAF_ROLL, index),
      foliage.rollJitter,
    );
    const factor: number = jitter(
      props.domain.seed,
      props.key,
      SALT_LEAF_SCALE,
      foliage.scaleJitter,
      index,
    );
    const scale: IAutoMovieVector3 = {
      x: foliage.size.x * factor,
      y: foliage.size.y * factor,
      z: foliage.size.z * factor,
    };
    // Roll first in the leaf's own frame, then align that frame's `+y` to the
    // branch: composing the other way would spin the blade about world `+y`
    // and a drooping branch would carry a fan of leaves in the wrong plane.
    let rotation: IAutoMovieQuaternion = multiply(align, roll);
    const translation: IAutoMovieVector3 = {
      x: props.base.x + props.axis.x * along,
      y: props.base.y + props.axis.y * along,
      z: props.base.z + props.axis.z * along,
    };
    if (attachment !== undefined && lean !== null) {
      // About the twig, the leaf leaves along the turned frame's -z.
      rotation = multiply(
        rotation,
        axisAngle({ x: 0, y: 1, z: 0 }, (index * attachment.divergenceDeg) % 360),
      );
      const stand: number =
        taperAt(props.radiusStart, props.radiusEnd, share) + attachment.petiole;
      const out: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 0, z: -stand });
      rotation = multiply(rotation, lean);
      const blade: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: scale.y / 2, z: 0 });
      translation.x += out.x + blade.x;
      translation.y += out.y + blade.y;
      translation.z += out.z + blade.z;
    }
    leaves.push({
      id: `${props.branch}:leaf#${index}`,
      branch: props.branch,
      translation,
      rotation,
      scale,
    });
  }
  return leaves;
}

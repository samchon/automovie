import type {
  IAutoMoviePlantingAttachment,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingOrganPlace,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import * as AutoMovieGeometryRotationOperations from "../../operations/AutoMovieGeometryRotationOperations";
import { plantingYaw } from "../planting-arrangement/plantingYaw";
import { SALT_ORGAN_ROLL } from "../planting-salts/SALT_ORGAN_ROLL";
import { SALT_ORGAN_SCALE } from "../planting-salts/SALT_ORGAN_SCALE";
import type { IBearOrganProps } from "./IBearOrganProps";
import { branchLength } from "./branchLength";
import { jitter } from "./jitter";
import { shortestArcFromUp } from "./shortestArcFromUp";
import { taperAt } from "./taperAt";

const seededValue = AutoMovieGeometryMath.seededValue;
const axisAngle = AutoMovieGeometryRotationOperations.axisAngle;
const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

/**
 * Places of one organ on one grown limb, in stable index order.
 *
 * The caller states how many the limb bears: what the density asks, or its
 * share of the recipe's organ cap. A density is leaves per metre and is
 * deliberately not capped — a moss is not a wrong plant.
 *
 * An attached organ turns about its twig, stands off the twig's surface and
 * leans by the insertion angle, its +x square to the twig: the frame
 * ProcThreeTree records for a leaf, from its base, its direction and its side
 * (68fe2ed, `src/leaf-transforms.js`, `leafRecorder`).
 *
 * @reference [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree): the frame of
 * a leaf
 */
export function bearOrgan(props: IBearOrganProps): IAutoMoviePlantingOrganPlace[] {
  const { organ, count, branches }: IBearOrganProps = props;
  const lengths: readonly number[] = branches.map(branchLength);
  const total: number = lengths.reduce((sum: number, length: number): number => sum + length, 0);
  const attachment: IAutoMoviePlantingAttachment | undefined = organ.attachment;
  const lean: IAutoMovieQuaternion | null =
    attachment === undefined
      ? null
      : axisAngle({ x: 1, y: 0, z: 0 }, -attachment.insertionDeg);
  const places: IAutoMoviePlantingOrganPlace[] = [];
  // The branch the organ stands on, and the length of those before it.
  let at: number = 0;
  let passed: number = 0;
  for (let index: number = 0; index < count; ++index) {
    const along: number = ((index + 0.5) / count) * total;
    while (at < branches.length - 1 && along > passed + lengths[at]!) passed += lengths[at++]!;
    const { id, start, end, radiusStart, radiusEnd }: IAutoMoviePlantingBranch = branches[at]!;
    const length: number = lengths[at]!;
    const share: number = (along - passed) / length;
    const align: IAutoMovieQuaternion = shortestArcFromUp({
      x: (end.x - start.x) / length,
      y: (end.y - start.y) / length,
      z: (end.z - start.z) / length,
    });
    const roll: IAutoMovieQuaternion = plantingYaw(
      seededValue(props.seed, props.key, SALT_ORGAN_ROLL, index),
      organ.rollJitter,
    );
    const factor: number = jitter(
      props.seed,
      props.key,
      SALT_ORGAN_SCALE,
      organ.scaleJitter,
      index,
    );
    const scale: IAutoMovieVector3 = {
      x: organ.size.x * factor,
      y: organ.size.y * factor,
      z: organ.size.z * factor,
    };
    // Roll first in the organ's own frame, then align that frame's `+y` to the
    // branch: composing the other way would spin the blade about world `+y`
    // and a drooping branch would carry a fan of leaves in the wrong plane.
    let rotation: IAutoMovieQuaternion = multiply(align, roll);
    const translation: IAutoMovieVector3 = {
      x: start.x + (end.x - start.x) * share,
      y: start.y + (end.y - start.y) * share,
      z: start.z + (end.z - start.z) * share,
    };
    if (attachment !== undefined && lean !== null) {
      // About the twig, the organ leaves along the turned frame's -z.
      rotation = multiply(
        rotation,
        axisAngle({ x: 0, y: 1, z: 0 }, (index * attachment.divergenceDeg) % 360),
      );
      const stand: number =
        taperAt(radiusStart, radiusEnd, share) + attachment.petiole;
      const out: IAutoMovieVector3 = rotateVector(rotation, {
        x: 0,
        y: 0,
        z: -stand,
      });
      rotation = multiply(rotation, lean);
      const blade: IAutoMovieVector3 = rotateVector(rotation, {
        x: 0,
        y: scale.y / 2,
        z: 0,
      });
      translation.x += out.x + blade.x;
      translation.y += out.y + blade.y;
      translation.z += out.z + blade.z;
    }
    places.push({
      id: `${props.limb}:${organ.id}#${index}`,
      branch: id,
      translation,
      rotation,
      scale,
    });
  }
  return places;
}

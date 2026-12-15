import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { QUADRUPED_PELVIS_RANGE } from "./QUADRUPED_PELVIS_RANGE";
import { highQuadrupedScapula as quadrupedScapulaHigh } from "./highQuadrupedScapula";
import { verticalQuadrupedRootRange } from "./verticalQuadrupedRootRange";

/**
 * One limb's lowest and highest root translation.
 */
export function limbBoundsQuadrupedRootRange(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  constraint: IQuadrupedRootRangeConstraint,
): [number, number] {
  const attachment: IAutoMovieVector3 = constraint.attachment;
  const goal: IAutoMovieVector3 = constraint.goal;
  const radial: IQuadrupedLimbRange = constraint.reach;
  if (
    radial.minimum < 0 ||
    radial.maximum <= 0 ||
    radial.maximum < radial.minimum
  )
    throw new RangeError(
      `The ${limb} root constraint needs a nonnegative reach band with a positive maximum`,
    );
  const horizontal: number = Math.hypot(
    goal.x - attachment.x,
    goal.z - attachment.z,
  );
  const high: number =
    constraint.scapula !== undefined
      ? quadrupedScapulaHigh(constraint.scapula, goal, radial)
      : constraint.pelvis !== undefined
        ? quadrupedScapulaHigh(
            constraint.pelvis,
            goal,
            radial,
            QUADRUPED_PELVIS_RANGE,
          )
        : horizontal <= radial.maximum
          ? goal.y - attachment.y + verticalQuadrupedRootRange(radial.maximum, horizontal)
          : -Infinity;
  const low: number =
    goal.y -
    attachment.y +
    (horizontal < radial.minimum ? verticalQuadrupedRootRange(radial.minimum, horizontal) : 0);
  return [low, high];
}

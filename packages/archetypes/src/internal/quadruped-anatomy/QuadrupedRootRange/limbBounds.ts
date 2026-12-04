import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IRange as IQuadrupedLimbRange } from "../QuadrupedLimb";
import { RANGE } from "../QuadrupedPelvis";
import { high as quadrupedScapulaHigh } from "../QuadrupedScapula";

import type { IConstraint } from "./IConstraint";
import { vertical } from "./vertical";

/**
 * One limb's lowest and highest root translation.
 */
export function limbBounds(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  constraint: IConstraint,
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
            RANGE,
          )
        : horizontal <= radial.maximum
          ? goal.y - attachment.y + vertical(radial.maximum, horizontal)
          : -Infinity;
  const low: number =
    goal.y -
    attachment.y +
    (horizontal < radial.minimum ? vertical(radial.minimum, horizontal) : 0);
  return [low, high];
}

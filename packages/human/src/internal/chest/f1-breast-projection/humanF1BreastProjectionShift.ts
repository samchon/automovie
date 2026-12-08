import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanF1BreastProjection } from "../../../generation/AutoMovieHumanF1BreastProjection";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";

/**
 * The world shift the breast's own scale takes, so the root law's move at its
 * anchor does not carry the trunk's relief a second time.
 *
 * @param prepared The unit field.
 * @param lambda The projection's ratio to f1's.
 * @param axis The breast's path direction at the person.
 * @returns The shift, mm; zero at f1's projection.
 */
export function humanF1BreastProjectionShift(
  prepared: AutoMovieHumanF1BreastProjection.IPrepared,
  lambda: number,
  axis: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return lambda === 1
    ? [0, 0, 0]
    : AutoMovieEngineSolidVector.scale(
        humanSegmentFrameUnit(axis),
        -(lambda - 1) * prepared.anchor,
      );
}

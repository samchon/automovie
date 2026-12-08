import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkRegion } from "../trunk-pose/prepareHumanTrunkRegion";
import { prepareStandPosture } from "./prepareStandPosture";

/**
 * How far the front of the chest stands ahead of the ankles' midpoint in the
 * standing posture, metres: the sternum region's forward offset with the
 * body's upright alignment and lean.
 * Parameter body: The body.
 * Returns: Metres.
 */
export function walkApproachChest(body: IAutoMovieMotionHumanBody): number {
  const posture: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const sternum: IAutoMovieVector3 = prepareHumanTrunkRegion({
    body,
    region: "sternum",
  })(posture).point;
  const ankles: number =
    (posture.limbs.leftLeg!.point.z + posture.limbs.rightLeg!.point.z) / 2;
  return sternum.z - ankles;
}

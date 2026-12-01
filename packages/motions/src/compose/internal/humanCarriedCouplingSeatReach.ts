import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCarriedCouplingPoseStood } from "./humanCarriedCouplingPoseStood";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Where a hand carries at, upright at the origin facing +Z: the shoulder's
 * joint, the upper arm hanging straight down, the forearm raised forward by
 * `elbow` degrees from hanging, and the palm's middle half a hand beyond the
 * wrist.
 * Parameter body: The bearer.
 * Parameter side: The hand.
 * Parameter elbow: The elbow's carrying flexion, degrees.
 * Returns: World metres.
 */
export function humanCarriedCouplingSeatReach(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbow: number,
): IAutoMovieVector3 {
  const shoulder: IAutoMovieVector3 = humanCarriedCouplingPoseStood(body, {
    incline: 0,
    depth: 0,
  })[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
  const rad: number = (elbow * Math.PI) / 180;
  const along: number = body.measure.forearm + body.measure.hand / 2;
  return {
    x: shoulder.x,
    y: shoulder.y - body.measure.upperArm - Math.cos(rad) * along,
    z: shoulder.z + Math.sin(rad) * along,
  };
}

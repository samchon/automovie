import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCarriedCouplingPoseStood } from "../placement/prepareHumanCarriedCouplingPoseStood";

/**
 * Where a hand carries at, upright at the origin facing +Z: the shoulder's
 * joint, the upper arm hanging straight down, the forearm raised forward by
 * `elbow` degrees from hanging, and the palm's middle half a hand beyond the
 * wrist.
 * Parameter body: The bearer.
 * Returns: Each hand's reader of the place, world metres, from the elbow's
 * carrying flexion, degrees.
 */
export function prepareHumanCarriedCouplingSeatReach(
  body: IAutoMovieMotionHumanBody,
): Record<AutoMovieHumanSide, (elbow: number) => IAutoMovieVector3> {
  const bones: IAutoMovieResolvedBones = prepareHumanCarriedCouplingPoseStood(
    body,
  )({ incline: 0, depth: 0 });
  const { upperArm }: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const along: number = body.measure.forearm + body.measure.hand / 2;
  function prepareHand(
    shoulder: IAutoMovieVector3,
  ): (elbow: number) => IAutoMovieVector3 {
    return (elbow: number): IAutoMovieVector3 => {
      const rad: number = (elbow * Math.PI) / 180;
      return {
        x: shoulder.x,
        y: shoulder.y - upperArm - Math.cos(rad) * along,
        z: shoulder.z + Math.sin(rad) * along,
      };
    };
  }
  return {
    left: prepareHand(
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
    ),
    right: prepareHand(
      bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    ),
  };
}

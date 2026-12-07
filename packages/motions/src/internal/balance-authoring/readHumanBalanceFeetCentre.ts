import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The point between the feet on the floor: the planted leg goals' mean
 * ankle, or the root over the lowest goal when a leg carries none.
 */
export function readHumanBalanceFeetCentre(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
  const left: IAutoMovieVector3 | undefined = posture.limbs.leftLeg?.point;
  const right: IAutoMovieVector3 | undefined = posture.limbs.rightLeg?.point;
  if (left !== undefined && right !== undefined)
    return AutoMovieEngineVector3.prepareLerp(left, right)(0.5);
  const one: IAutoMovieVector3 | undefined = left ?? right;
  return { x: posture.root.x, y: one?.y ?? 0, z: posture.root.z };
}

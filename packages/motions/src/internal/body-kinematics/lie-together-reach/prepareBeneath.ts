import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones, IAutoMovieVector3, IAutoMovieMotionHumanColliders } from "@automovie/interface";
import { prepareHumanCollidersCast } from "../../collider-distance/prepareHumanCollidersCast";

/**
 * The partner's surface straight beneath a point: the first of their
 * colliders a ray down from above them meets.
 * Parameter partner: The partner's body.
 * Parameter bones: The partner's bones.
 * Parameter point: The point, world metres.
 * Returns: The hit, or undefined where nothing of the partner lies beneath.
 */
export function prepareBeneath(
  partner: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
): (point: IAutoMovieVector3) => IAutoMovieMotionHumanColliders.IHit | undefined {
  const cast = prepareHumanCollidersCast(partner)(bones);
  const depth: number = partner.measure.chestDepth;
  return (point: IAutoMovieVector3) => {
    const above: number = point.y + depth;
    return cast({ ...point, y: above }, { x: 0, y: -1, z: 0 }, above + depth);
  };
}

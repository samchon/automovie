import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersCast } from "../../collider-distance/prepareHumanCollidersCast";
import { HumanColliderBound } from "../bounds/HumanColliderBound";
import { prepareHumanColliderPlacementPlace } from "../prepareHumanColliderPlacementPlace";

/**
 * Prepare to place this thigh's collider and trace the support ray.
 *
 * The ray runs in the thigh's current frame.
 *
 * @param body The body.
 * @returns For the bones, and the point and normal of the ray, the point the
 *   ray hits.
 */
export function prepareCast(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
) => (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IAutoMovieVector3 {
  // Each segment's largest bounding radius, prepared with the placement.
  const place: ReturnType<
    typeof prepareHumanColliderPlacementPlace<number>
  > = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    (segment: IAutoMovieMotionHumanColliders.ISegment): number =>
      Math.max(
        0,
        ...segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): number =>
            HumanColliderBound(shape).radius,
        ),
      ),
  );
  const castOf: ReturnType<typeof prepareHumanCollidersCast> =
    prepareHumanCollidersCast(body);
  return (bones: IAutoMovieResolvedBones) => {
    let ball: number = 0;
    for (const segment of place(bones)) ball = Math.max(ball, segment.prepared);
    const cast: ReturnType<ReturnType<typeof prepareHumanCollidersCast>> | undefined =
      ball === 0 ? undefined : castOf(bones);
    return (
      point: IAutoMovieVector3,
      normal: IAutoMovieVector3,
    ): IAutoMovieVector3 =>
      cast === undefined
        ? point
        : (cast(
            AutoMovieEngineVector3.addScaled(point, normal, 2 * ball),
            AutoMovieEngineVector3.scale(normal, -1),
            4 * ball,
          )?.point ?? point);
  };
}

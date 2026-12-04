import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliderBound } from "../../internal/collider-placement/bounds/HumanColliderBound";
import { listResolvedBones } from "../../internal/prop-interception/listResolvedBones";
import { prepareHumanColliderPlacementPlace } from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";
import { prepareHumanCollidersCast } from "../../internal/collider-distance/prepareHumanCollidersCast";

/*
 * Prepare the seated palm's fixed ray against its own thigh in bone metres. The
 * same rigid bone transports both the collider and the authored ray, so their
 * intersection only needs to be found once. Each query places the hit on the
 * actual current thigh frame from the seated leg fit.
 */
export function prepareThighSkin(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (thigh: IAutoMovieResolvedBone) => IAutoMovieVector3 {
  const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"]["thighFrontLeft"] =
    body.surfaces.regions[
      side === "left" ? "thighFrontLeft" : "thighFrontRight"
    ];
  const identity: IAutoMovieResolvedBone["worldRotation"] = {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };
  const neutral: IAutoMovieResolvedBones = listResolvedBones([
    {
      bone: frame.bone,
      localRotation: identity,
      worldPosition: { x: 0, y: 0, z: 0 },
      worldRotation: identity,
    },
  ]);
  const skin: IAutoMovieVector3 = prepareThighSkin.prepareCast(body)(neutral)(
    frame.point,
    frame.normal,
  );
  return (thigh: IAutoMovieResolvedBone): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      thigh.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(thigh.worldRotation, skin),
    );
}

/*
 * The shared ray for local and current world thigh frames.
 */
export namespace prepareThighSkin {
  /*
   * Place this thigh's collider and trace the support ray in its current frame.
   * Parameter body: The body.
   * Returns: For the bones, and the point and normal of the ray, the point the
   * ray hits.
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
      for (const segment of place(bones))
        ball = Math.max(ball, segment.prepared);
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
}

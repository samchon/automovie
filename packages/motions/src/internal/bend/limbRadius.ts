import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../reference-frames/ZERO";

/**
 * The farthest a limb's colliders reach from the limb's axis, metres.
 *
 * The axis runs from the bone's joint toward its child's joint, both rigid in
 * the bone's frame, so the reach is the same in every pose and at every twist.
 * A body's measured limb radius (`measure.forearmRadius`) is half the
 * collider's least width, the depth a flat contact presses to. A ring of
 * facets stands out past it at its vertices, an octagon's by 1/cos 22.5°,
 * about 8 % more. Two limbs whose axes stand their two reaches
 * apart cannot touch however either twists, which a sum of measured radii
 * does not ensure.
 *
 * A sphere reaches its centre's distance plus its radius; a capsule the
 * farther of its two end centres plus its radius; a box and a hull their
 * farthest corner or vertex, since the distance from a line is convex.
 *
 * @param body The body whose colliders are read.
 * @param bone The limb's bone.
 * @param child The bone whose joint ends the limb's axis.
 * @returns The colliders' greatest distance from the axis.
 */
export function limbRadius(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  child: AutoMovieHumanoidBone,
): number {
  const segment: IAutoMovieMotionHumanColliders.ISegment | undefined =
    body.colliders.segments.find(
      (s: IAutoMovieMotionHumanColliders.ISegment): boolean => s.bone === bone,
    );
  const end: IAutoMovieBone | undefined =
    body.bones[AutoMovieCoreBoneIndex[child]];
  if (segment === undefined || end === undefined)
    throw new Error(`The body gives ${bone} no collider axis to ${child}`);
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    end.rest.translation,
  );
  // A point of a shape, from its own frame into the bone's.
  function place(
    shape: IAutoMoviePhysicalShape,
    local: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      segment!.offset,
      AutoMovieCoreQuaternion.rotateVector(
        segment!.rotation,
        AutoMovieCoreVector3.add(
          shape.transform.position,
          AutoMovieCoreQuaternion.rotateVector(shape.transform.rotation, local),
        ),
      ),
    );
  }
  function off(point: IAutoMovieVector3): number {
    return AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.subtract(
        point,
        AutoMovieCoreVector3.scale(axis, AutoMovieCoreVector3.dot(point, axis)),
      ),
    );
  }
  let reach: number = 0;
  for (const shape of segment.shapes)
    switch (shape.kind) {
      case "sphere":
        reach = Math.max(reach, off(place(shape, ZERO)) + shape.radius);
        break;
      case "capsule":
        for (const y of [-shape.halfLength, shape.halfLength])
          reach = Math.max(
            reach,
            off(place(shape, { x: 0, y, z: 0 })) + shape.radius,
          );
        break;
      case "box":
        for (const x of [-1, 1])
          for (const y of [-1, 1])
            for (const z of [-1, 1])
              reach = Math.max(
                reach,
                off(
                  place(shape, {
                    x: x * shape.halfExtents.x,
                    y: y * shape.halfExtents.y,
                    z: z * shape.halfExtents.z,
                  }),
                ),
              );
        break;
      case "hull":
        for (const point of shape.points)
          reach = Math.max(reach, off(place(shape, point)));
        break;
    }
  return reach;
}

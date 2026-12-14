import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBall } from "../../ball-play/IHumanBall";
import { HumanColliderCorners } from "../../collider-placement/bounds/HumanColliderCorners";
import { prepareHumanShapeFramingSphere } from "../../pose-clearance/prepareHumanShapeFramingSphere";
import type { IHumanArmHeld } from "./IHumanArmHeld";

/**
 * An object the hand holds, prepared once for the frames of a problem: a body
 * attached to the hand's link, as MoveIt's `AttachedBody` keeps its shapes at
 * a fixed pose in the attaching link's frame (moveit2
 * `moveit_core/robot_state/src/attached_body.cpp`, `computeTransform`), so the
 * hand's pose alone places it at every instant. Its probes are its shapes'
 * corners, read as the audit reads a collider's (`HumanColliderCorners`), and
 * its reach their bounding spheres' farthest point.
 * Parameter held: The held collider in the hand's frame.
 * Returns: Its collider, probes and reach in the hand's frame.
 */
export function prepareHumanArmHeld(
  held: IAutoMovieMotionHumanColliders.IFramed,
): IHumanArmHeld {
  const probes: IAutoMovieVector3[] = [];
  let far: number = 0;
  for (const shape of held.shapes) {
    const ball: IHumanBall = prepareHumanShapeFramingSphere(shape)(held.pose);
    far = Math.max(far, AutoMovieCoreVector3.length(ball.centre) + ball.radius);
    for (const corner of HumanColliderCorners(shape))
      probes.push(
        AutoMovieCoreVector3.add(
          held.pose.position,
          AutoMovieCoreQuaternion.rotateVector(
            held.pose.rotation,
            AutoMovieCoreVector3.add(
              shape.transform.position,
              AutoMovieCoreQuaternion.rotateVector(
                shape.transform.rotation,
                corner,
              ),
            ),
          ),
        ),
      );
  }
  return { collider: held, probes, far };
}

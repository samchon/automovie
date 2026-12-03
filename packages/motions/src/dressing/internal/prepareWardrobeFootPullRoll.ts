import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanGraspRoll } from "../../handling/internal/prepareHumanGraspRoll";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Turn a held cylindrical pull toward the clear side of the seated shank. */
export function prepareWardrobeFootPullRoll(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pull: IAutoMovieAffordance,
): (
  shoe: IAutoMovieRigidTransform,
  support: IAutoMovieMotionHumanPosture,
  wrist: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieMotionHumanHand.IWrist {
  const shank: AutoMovieHumanoidBone = `${side}LowerLeg`;
  const resolve = prepareResolveHumanPosture(body, [shank, `${side}Foot`]);
  const read = preparePoseBones(body, [shank]);
  const shapeBounds = prepareHumanColliderPlacementPlace(
    body.colliders.segments.filter(({ bone }) => bone === shank),
    ({ shapes }) =>
      shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  const pullAlong = AutoMovieEngineQuaternion.rotateVector(
    pull.frame.rotation,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  return (shoe, support, wrist) => {
    const pivot = AutoMovieEngineRigidTransform.preparePoint(shoe)(
      pull.frame.translation,
    );
    const axis = AutoMovieEngineQuaternion.rotateVector(
      shoe.rotation,
      pullAlong,
    );
    const back = AutoMovieEngineQuaternion.rotateVector(shoe.rotation, {
      x: 0,
      y: 0,
      z: -1,
    });
    const across = AutoMovieEngineVector3.addScaled(
      back,
      axis,
      -AutoMovieEngineVector3.dot(back, axis),
    );
    if (AutoMovieEngineVector3.length(across) <= 1e-9) return wrist;
    const rear = AutoMovieEngineVector3.normalize(across);
    const upright = AutoMovieEngineVector3.cross(axis, rear);
    const up = upright.y >= 0
      ? upright
      : AutoMovieEngineVector3.scale(upright, -1);
    const offset = AutoMovieEngineVector3.subtract(wrist.point, pivot);
    const old = AutoMovieEngineVector3.dot(offset, rear);
    const high = AutoMovieEngineVector3.dot(offset, up);
    const radius = Math.hypot(old, high);
    if (radius === 0) return wrist;

    // The wrist circle and the rear support plane are in the same pull frame.
    // Retain the higher of the circle's two crossings so the arm can reach.
    const relative = AutoMovieEngineRigidTransform.prepareRelative({
      position: pivot,
      rotation: AutoMovieEngineMath.rotationBetween({ x: 1, y: 0, z: 0 }, rear),
    });
    let clearance = old;
    for (const { pose, prepared } of shapeBounds(read(resolve(support).pose))) {
      const placed = relative(pose);
      for (const bounds of prepared)
        clearance = Math.max(
          clearance,
          bounds(placed).max.x + body.measure.forearmRadius,
        );
    }
    if (clearance <= old) return wrist;
    const behind = Math.min(radius, clearance);
    const toward = AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(pivot, rear, behind),
      up,
      Math.sqrt(Math.max(0, radius * radius - behind * behind)),
    );
    return prepareHumanGraspRoll(pivot, axis, toward)(wrist);
  };
}

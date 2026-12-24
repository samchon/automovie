import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieQuaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

// Without an edge, swing the entered shaft onto the goal's +Z without
// importing the target's roll. ozz-animation 744eb9d9
// src/animation/runtime/ik_aim_job.cc:123-183 and
// test/animation/runtime/ik_aim_job_tests.cc:157-191,449-525.
export function prepareAxisWrist(
  material: Frame,
  entry: Frame,
  via?: Vector,
  roll = 0,
): (
  placed: Frame,
) => Frame {
  const forward: Vector = { x: 0, y: 0, z: 1 };
  const entered: IAutoMovieQuaternion = Q.normalize(
    Q.multiply(entry.rotation, material.rotation),
  );
  const align = Rotation.prepareShortestArcFrom(
    Q.rotateVector(entered, forward),
  );
  // A circular stroke can present the shaft normal to its plane and then
  // incline it. Transport the grasp through both swings without adding roll.
  const aligned = via ? Q.multiply(align(via), entered) : entered;
  const neutral = roll === 0
    ? aligned
    : Q.multiply(aligned, Q.prepareAxisAngle(forward)(roll));
  const swing = via ? Rotation.prepareShortestArcFrom(via) : align;
  const parent: (world: Frame) => Frame = Rigid.prepareParent(material);
  return (placed: Frame): Frame => {
    const turn: IAutoMovieQuaternion = swing(
      Q.rotateVector(placed.rotation, forward),
    );
    return parent({
      position: placed.position,
      rotation: Q.multiply(turn, neutral),
    });
  };
}

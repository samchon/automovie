import {
  AutoMovieCorePhysicalRotationVector,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionGroupMember } from "./IMotionGroupMember";

/**
 * Read how far a frame stands from its target, and how the error changes with
 * the frames' motion.
 *
 * The error is tesseract's `calcTransformError` (tesseract-robotics/tesseract
 * bbc10639, `common/src/utils.cpp`): the source seen from the target, its place
 * and its rotation vector within half a turn. TrajOpt takes its slopes by
 * forward differences (`DynamicCartPoseJacCalculator`,
 * `trajopt/src/kinematic_terms.cpp`). Here they follow in closed form from the
 * frames' twists, the rotation's through the inverse left Jacobian of SO(3).
 *
 * @param target The target's world frame.
 * @param source The source's world frame.
 * @returns The six errors and the reader of their rates under a twist of each
 *   frame, null for a frame at rest.
 */
export function linearisePoseError(
  target: IAutoMovieRigidTransform,
  source: IAutoMovieRigidTransform,
): IPoseError {
  const { position, rotation }: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(target)(source);
  const turn: IAutoMovieVector3 =
    AutoMovieCorePhysicalRotationVector.log(rotation);
  const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.prepareLocalDirection(target);
  return {
    error: [position.x, position.y, position.z, turn.x, turn.y, turn.z],
    rate: (
      targetTwist: IMotionGroupMember.ITwist | null,
      sourceTwist: IMotionGroupMember.ITwist | null,
    ): readonly number[] => {
      const moved: IMotionGroupMember.ITwist = relative(
        targetTwist,
        sourceTwist,
      );
      // The target's material at the source's origin moves with the target, so
      // its velocity there is what the source's is measured against.
      const place: IAutoMovieVector3 = local(
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.cross(moved.angular, source.position),
          moved.linear,
        ),
      );
      const turned: IAutoMovieVector3 =
        AutoMovieCorePhysicalRotationVector.derivative(
          turn,
          local(moved.angular),
        );
      return [place.x, place.y, place.z, turned.x, turned.y, turned.z];
    },
  };
}

/** The source's twist less the target's. */
function relative(
  target: IMotionGroupMember.ITwist | null,
  source: IMotionGroupMember.ITwist | null,
): IMotionGroupMember.ITwist {
  return {
    angular: AutoMovieCoreVector3.subtract(
      source?.angular ?? REST,
      target?.angular ?? REST,
    ),
    linear: AutoMovieCoreVector3.subtract(
      source?.linear ?? REST,
      target?.linear ?? REST,
    ),
  };
}

const REST: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A pose error and its rates. */
interface IPoseError {
  /** Metres along the target's axes, then the rotation vector's radians. */
  readonly error: readonly number[];

  /** The errors' rates under a twist of each frame. */
  rate(
    target: IMotionGroupMember.ITwist | null,
    source: IMotionGroupMember.ITwist | null,
  ): readonly number[];
}

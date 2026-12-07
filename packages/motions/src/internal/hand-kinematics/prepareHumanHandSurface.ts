import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  placeHumanHandSurfaceOnBone as placed,
} from "./placeHumanHandSurfaceOnBone";

/**
 * Prepare an immutable surface offset and world rotation.
 *
 * Inputs are the fixed local metre offset and original world quaternion;
 * every call reads its actual world target and returns fresh point/rotation
 * records. The rotated local offset is independent of world translation, so
 * its original quaternion-vector computation is performed once and each
 * current target receives the same original subtraction. Private scalar
 * snapshots and the shared placed assembler separate invariant rotation from
 * varying target translation. Arithmetic grouping and unnormalized rotation
 * semantics match cold placement; copied output rotations prevent a consumer
 * from changing later prepared results. One quaternion-vector rotation is
 * shared by Q reads; each read still subtracts its actual target and
 * allocates fresh result, point and rotation records. Runtime improvement is
 * unmeasured. Local offset and rotation values are copied before preparation;
 * caller edits and output mutation cannot change them, while genuinely
 * changed fixed geometry requires new preparation. The returned closure owns
 * one quaternion and one rotated vector until its action releases it, with no
 * body reference, time history, input record or handle retained.
 */
export function prepareHumanHandSurface(
  local: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): (at: IAutoMovieVector3) => IAutoMovieMotionHumanHand.IWrist {
  const rotation: IAutoMovieQuaternion = { ...turn };
  const shift: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      ...local,
    },
  );
  return (at: IAutoMovieVector3): IAutoMovieMotionHumanHand.IWrist =>
    placed(at, { ...rotation }, shift);
}

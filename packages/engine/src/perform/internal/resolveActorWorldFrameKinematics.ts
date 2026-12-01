import type {
  IAutoMovieActorContext,
  IAutoMovieActorWorldFrame,
  IAutoMovieMotion,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import {
  sampleMotionMotionSampling,
} from "../../motion/internal/sampleMotionMotionSampling";
import { actorContextWorldFrame } from "./actorContextWorldFrame";

/*
 * Resolve an admitted motion root at shot-local seconds through the context's
 * staged rigid world frame. Missing motion or a null sampled root returns null.
 * Output rotation and heading include the motion root; root scale is not
 * represented.
 */
export function resolveActorWorldFrameKinematics(
  context: IAutoMovieActorContext,
  motion: IAutoMovieMotion | undefined,
  seconds: number,
): IAutoMovieActorWorldFrame | null {
  if (motion === undefined) return null;
  const root: IAutoMovieTransform | null = sampleMotionMotionSampling.root(motion, seconds);
  if (root === null) return null;
  const staged: IAutoMovieActorWorldFrame = actorContextWorldFrame(context);
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    staged.rotation,
    root.rotation,
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return {
    position: AutoMovieEngineVector3.add(
      staged.position,
      AutoMovieEngineQuaternion.rotateVector(staged.rotation, root.translation),
    ),
    rotation,
    facingDeg: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
  };
}

import type { IAutoMovieTransform } from "@automovie/interface";

import { applyRigidContactMotionRigidContactFrames } from "./applyRigidContactMotionRigidContactFrames";

/**
 * Place a child contact under a parent's rigid rotation and origin while retaining the child's scale.
 */
export function composeContactFramesRigidContactFrames(
  parent: IAutoMovieTransform,
  child: IAutoMovieTransform,
): IAutoMovieTransform {
  return applyRigidContactMotionRigidContactFrames(
    { rotation: parent.rotation, translation: parent.translation },
    child,
  );
}

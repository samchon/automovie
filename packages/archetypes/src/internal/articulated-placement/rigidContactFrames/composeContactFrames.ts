import type { IAutoMovieTransform } from "@automovie/interface";

import { applyRigidContactMotion } from "./applyRigidContactMotion";

/**
 * Place a child contact under a parent's rigid rotation and origin while retaining the child's scale.
 */
export function composeContactFrames(
  parent: IAutoMovieTransform,
  child: IAutoMovieTransform,
): IAutoMovieTransform {
  return applyRigidContactMotion(
    { rotation: parent.rotation, translation: parent.translation },
    child,
  );
}

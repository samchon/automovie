import type { IAutoMovieTransform } from "@automovie/interface";

import { applyRigidContactMotion } from "./applyRigidContactMotion";

export function composeContactFrames(
  parent: IAutoMovieTransform,
  child: IAutoMovieTransform,
): IAutoMovieTransform {
  return applyRigidContactMotion(
    { rotation: parent.rotation, translation: parent.translation },
    child,
  );
}

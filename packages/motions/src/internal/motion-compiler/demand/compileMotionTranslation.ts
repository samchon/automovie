import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Compose a translation track whose local orientation is invariant. A fixed
 * parent makes the composed orientation loop-invariant too. A live parent
 * may change even on repeated reads of exactly the same sample.
 */
export function compileMotionTranslation(
  rotation: IAutoMovieQuaternion,
  parent: { type: "fixed"; frame: IAutoMovieRigidTransform } | { type: "live" },
): (
  position: IAutoMovieVector3,
  frame: IAutoMovieRigidTransform,
) => IAutoMovieRigidTransform {
  if (parent.type === "live")
    return (
      position: IAutoMovieVector3,
      frame: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform =>
      AutoMovieCoreRigidTransform.prepareCompose(frame)({ position, rotation });
  let fixed: IAutoMovieRigidTransform | undefined;
  let point: ReturnType<typeof AutoMovieCoreRigidTransform.preparePoint> | undefined;
  let heading: IAutoMovieQuaternion | undefined;
  return (position: IAutoMovieVector3): IAutoMovieRigidTransform => {
    // preparePoint reads its frame again per sample. Bind both invariant
    // channels on the first real demand, leaving unused tracks untouched.
    fixed ??= {
      position: parent.frame.position,
      rotation: parent.frame.rotation,
    };
    point ??= AutoMovieCoreRigidTransform.preparePoint(fixed);
    return {
      position: point(position),
      rotation: { ...(heading ??= AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(fixed.rotation, rotation),
      )) },
    };
  };
}

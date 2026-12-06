import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";


/** Prepare the inertia map in world axes. */
export function prepareXpbdInertiaApply(
  orientation: IAutoMovieQuaternion,
  inertiaRotation: IAutoMovieQuaternion,
  principal: (local: IAutoMovieVector3) => IAutoMovieVector3,
): (v: IAutoMovieVector3) => IAutoMovieVector3 {
  const r: IAutoMovieQuaternion = multiplyQuaternion(
    orientation,
    inertiaRotation,
  );
  const inverse: IAutoMovieQuaternion = inverseQuaternion(r);
  return (v) =>
    rotateVectorQuaternion(
      r,
      principal(rotateVectorQuaternion(inverse, v)),
    );
}

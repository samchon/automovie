import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/** Prepare the inertia map in world axes. */
export function prepareXpbdInertiaApply(
  orientation: IAutoMovieQuaternion,
  inertiaRotation: IAutoMovieQuaternion,
  principal: (local: IAutoMovieVector3) => IAutoMovieVector3,
): (v: IAutoMovieVector3) => IAutoMovieVector3 {
  const r: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    orientation,
    inertiaRotation,
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(r);
  return (v) =>
    AutoMovieEngineQuaternion.rotateVector(
      r,
      principal(AutoMovieEngineQuaternion.rotateVector(inverse, v)),
    );
}

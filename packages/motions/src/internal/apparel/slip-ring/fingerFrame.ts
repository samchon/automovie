import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The ring's socket declares its hole along +Y. A finger bone's rest +Y
 * does not necessarily follow the finger, so read the actual seat-to-tip
 * chord. Keep the phalanx's transverse reference to give the freed roll a
 * reproducible starting frame.
 */
export function fingerFrame(
  axial: IAutoMovieVector3,
  phalanx: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  const y: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(axial);
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    y,
    AutoMovieCoreQuaternion.rotateVector(phalanx, { x: 0, y: 1, z: 0 }),
  );
  const lateral: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    y,
    AutoMovieCoreQuaternion.rotateVector(phalanx, { x: 0, y: 0, z: 1 }),
  );
  const x: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.length(normal) >=
      AutoMovieCoreVector3.length(lateral)
      ? normal
      : lateral,
  );
  return AutoMovieCoreMath.quaternionFromBasis(
    x,
    y,
    AutoMovieCoreVector3.cross(x, y),
  );
}

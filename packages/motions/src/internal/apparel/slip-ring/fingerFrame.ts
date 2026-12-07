import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axial);
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    y,
    AutoMovieEngineQuaternion.rotateVector(phalanx, { x: 0, y: 1, z: 0 }),
  );
  const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    y,
    AutoMovieEngineQuaternion.rotateVector(phalanx, { x: 0, y: 0, z: 1 }),
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.length(normal) >=
      AutoMovieEngineVector3.length(lateral)
      ? normal
      : lateral,
  );
  return AutoMovieEngineMath.quaternionFromBasis(
    x,
    y,
    AutoMovieEngineVector3.cross(x, y),
  );
}

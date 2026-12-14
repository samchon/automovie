import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Use projected gravity, or the least parallel basis axis when it vanishes.
 */
export function sagDirection(
  chord: IAutoMovieVector3,
  gravity: IAutoMovieVector3,
): IAutoMovieVector3 {
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    AutoMovieCoreVector3.normalize(gravity),
    chord,
  );
  if (AutoMovieCoreVector3.length(normal) > 0)
    return AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.cross(chord, normal),
    );
  const perpendicular: IAutoMovieVector3 =
    Math.abs(chord.x) <= Math.abs(chord.y) &&
    Math.abs(chord.x) <= Math.abs(chord.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(chord.y) <= Math.abs(chord.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  return AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.cross(
      chord,
      AutoMovieCoreVector3.cross(perpendicular, chord),
    ),
  );
}

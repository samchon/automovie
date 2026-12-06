import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Use projected gravity, or the least parallel basis axis when it vanishes.
 */
export function sagDirection(
  chord: IAutoMovieVector3,
  gravity: IAutoMovieVector3,
): IAutoMovieVector3 {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    AutoMovieEngineVector3.normalize(gravity),
    chord,
  );
  if (AutoMovieEngineVector3.length(normal) > 0)
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(chord, normal),
    );
  const perpendicular: IAutoMovieVector3 =
    Math.abs(chord.x) <= Math.abs(chord.y) &&
    Math.abs(chord.x) <= Math.abs(chord.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(chord.y) <= Math.abs(chord.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(
      chord,
      AutoMovieEngineVector3.cross(perpendicular, chord),
    ),
  );
}

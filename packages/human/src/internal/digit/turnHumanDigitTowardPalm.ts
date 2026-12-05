import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Turn a digit direction toward the palm in their plane by degrees. */
export function turnHumanDigitTowardPalm(
  direction: AutoMovieVector3Tuple,
  palmar: AutoMovieVector3Tuple,
  degrees: number,
): AutoMovieVector3Tuple {
  const normal: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(
      palmar,
      AutoMovieEngineSolidVector.scale(
        direction,
        AutoMovieEngineSolidVector.dot(palmar, direction),
      ),
    ),
  );
  const radians: number = (degrees * Math.PI) / 180;
  return AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(direction, Math.cos(radians)),
      AutoMovieEngineSolidVector.scale(normal, Math.sin(radians)),
    ),
  );
}

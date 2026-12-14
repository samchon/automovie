import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Turn a digit direction toward the palm in their plane by degrees. */
export function turnHumanDigitTowardPalm(
  direction: AutoMovieVector3Tuple,
  palmar: AutoMovieVector3Tuple,
  degrees: number,
): AutoMovieVector3Tuple {
  const normal: AutoMovieVector3Tuple = AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(
      palmar,
      AutoMovieCoreSolidVector.scale(
        direction,
        AutoMovieCoreSolidVector.dot(palmar, direction),
      ),
    ),
  );
  const radians: number = (degrees * Math.PI) / 180;
  return AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.scale(direction, Math.cos(radians)),
      AutoMovieCoreSolidVector.scale(normal, Math.sin(radians)),
    ),
  );
}

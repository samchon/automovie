import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Turn a digit direction toward the palm in their plane by degrees. */
export function turnHumanDigitTowardPalm(
  direction: AutoMovieVector3Tuple,
  palmar: AutoMovieVector3Tuple,
  degrees: number,
): AutoMovieVector3Tuple {
  const normal: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
    AutoMovieGeometrySolidVector.sub(
      palmar,
      AutoMovieGeometrySolidVector.scale(
        direction,
        AutoMovieGeometrySolidVector.dot(palmar, direction),
      ),
    ),
  );
  const radians: number = (degrees * Math.PI) / 180;
  return AutoMovieGeometryVector3.normalizeTuple(
    AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.scale(
        direction,
        AutoMovieGeometryMath.cos(radians),
      ),
      AutoMovieGeometrySolidVector.scale(
        normal,
        AutoMovieGeometryMath.sin(radians),
      ),
    ),
  );
}

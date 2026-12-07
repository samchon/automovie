import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandDigitLaw,
} from "@automovie/interface";

/** Axes across a digit's line: toward the thumb's side and through the hand. */
export function humanHandDigitLawDigitAxes(
  t: AutoMovieVector3Tuple,
): IAutoMovieHumanHandDigitLaw.DigitAxesResult {
  const k: number = t[1];
  const b: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple([
    -k * t[0],
    1 - k * t[1],
    -k * t[2],
  ]);
  return [b, AutoMovieEngineSolidVector.cross(t, b)];
}

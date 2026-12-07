import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import "../../../generation/AutoMovieHumanF1NativeSites";

/**
 * A fixed translation of an original datum-defined path; directions and
 * total2 are retained.
 */
export function humanF1NativeCalibrationTranslated(
  axis: IAutoMovieViewAxis.IAxis,
  delta: AutoMovieVector3Tuple,
): IAutoMovieViewAxis.IAxis {
  if (delta.every((value: number): boolean => value === 0)) return axis;

  /**
   * Translate only frame origins; the original differential vectors remain
   * untouched.
   */
  function frame(f: IAutoMovieLoftSectionFrame): IAutoMovieLoftSectionFrame {
    return { ...f, origin: AutoMovieEngineSolidVector.add(f.origin, delta) };
  }
  return {
    at: (s: number): IAutoMovieLoftSectionFrame => frame(axis.at(s)),
    jet: (
      s: number,
      p: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
    ): IAutoMovieViewAxisJet.IJet | null => {
      const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(s, p) ?? null;
      return jet === null ? null : { ...jet, value: frame(jet.value) };
    },
  };
}

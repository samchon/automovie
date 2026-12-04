import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHandClear, IAutoMovieHumanHandDigit } from "@automovie/interface";
import { AutoMovieHumanHandDigitLaw } from "../../../generation/AutoMovieHumanHandDigitLaw";

export function firstOf(
  d: IAutoMovieHumanHandDigit,
  clear: readonly IAutoMovieHumanHandClear[],
): number {
  for (let s: number = 0; s < d.cap - 3; s += 0.05) {
    const c: AutoMovieVector3Tuple = AutoMovieHumanHandDigitLaw.linePoint(
      d,
      s,
    );
    const t: AutoMovieVector3Tuple = AutoMovieHumanHandDigitLaw.lineTangent(
      d,
      s,
    );
    if (
      clear.every(
        (x: IAutoMovieHumanHandClear): boolean =>
          AutoMovieEngineSolidVector.dot(
            AutoMovieEngineSolidVector.sub(x.point, c),
            t,
          ) <= -x.margin,
      )
    )
      return s;
  }
  return d.cap - 3;
}

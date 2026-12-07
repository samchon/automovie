import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHandClear, IAutoMovieHumanHandDigit } from "@automovie/interface";
import { humanHandDigitLawLinePoint } from "../../digit/hand-digit-law/humanHandDigitLawLinePoint";
import { humanHandDigitLawLineTangent } from "../../digit/hand-digit-law/humanHandDigitLawLineTangent";

/**
 * The first station of a digit whose section, square to its line, has every
 * point it must clear behind it by that point's margin: its arcs of the
 * parent's ring and its webs' crests, so every column of the web descends.
 */
export function humanHandWebFirstOf(
  d: IAutoMovieHumanHandDigit,
  clear: readonly IAutoMovieHumanHandClear[],
): number {
  for (let s: number = 0; s < d.cap - 3; s += 0.05) {
    const c: AutoMovieVector3Tuple = humanHandDigitLawLinePoint(
      d,
      s,
    );
    const t: AutoMovieVector3Tuple = humanHandDigitLawLineTangent(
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

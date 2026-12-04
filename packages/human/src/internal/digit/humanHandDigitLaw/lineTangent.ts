import { AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHandDigit } from "@automovie/interface";

import { linePoint } from "./linePoint";

export function lineTangent(
  d: IAutoMovieHumanHandDigit,
  s: number,
): AutoMovieVector3Tuple {
  return AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(
      linePoint(d, s + 0.05),
      linePoint(d, s - 0.05),
    ),
  );
}

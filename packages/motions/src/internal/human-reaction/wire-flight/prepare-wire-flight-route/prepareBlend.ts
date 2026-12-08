import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBlend } from "./IBlend";

export function prepareBlend(ta: number, tb: number): IBlend {
  const span: number = tb - ta;
  return (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      a,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(b, a),
        (t - ta) / span,
      ),
    );
}

import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBlend } from "./IBlend";

export function prepareBlend(ta: number, tb: number): IBlend {
  const span: number = tb - ta;
  return (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      a,
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(b, a),
        (t - ta) / span,
      ),
    );
}

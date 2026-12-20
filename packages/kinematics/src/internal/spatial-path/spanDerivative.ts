import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathSpan } from "./IPathSpan";

export function spanDerivative(span: IPathSpan, t: number): IAutoMovieVector3 {
  return V.add(span.linear, V.scale(V.add(V.scale(span.quadratic, 2), V.scale(span.cubic, 3 * t)), t));
}

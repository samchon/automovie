import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathSpan } from "./IPathSpan";

export function spanPoint(span: IPathSpan, t: number): IAutoMovieVector3 {
  if (t === 0) return { ...span.a };
  if (t === 1) return { ...span.b };
  return V.add(span.a, V.scale(V.add(span.linear,
    V.scale(V.add(span.quadratic, V.scale(span.cubic, t)), t)), t));
}

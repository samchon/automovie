import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRoute } from "./IRoute";

export function timedPoint(
  origin: IAutoMovieVector3,
  span: IRoute.ICubic,
  u: number,
): IAutoMovieVector3 {
  if (u === 1) return { ...span.target };
  return V.addScaled(
    origin,
    V.addScaled(span.linear, V.addScaled(span.quadratic, span.cubic, u), u),
    u,
  );
}

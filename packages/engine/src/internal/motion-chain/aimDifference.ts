import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { ALIGNED } from "./ALIGNED";
import type { IAimDifference } from "./IAimDifference";
import type { IAimRay } from "./IAimRay";

export function aimDifference(
  ray: IAimRay,
  target: IAutoMovieVector3,
): IAimDifference {
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    target,
    ray.origin,
  );
  if (AutoMovieEngineVector3.length(toward) === 0)
    throw new RangeError(
      "A chain aim's target lies at its aimed axis's origin",
    );
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(toward);
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    ray.direction,
    direction,
  );
  const sine: number = AutoMovieEngineVector3.length(cross);
  const cosine: number = AutoMovieEngineVector3.dot(ray.direction, direction);
  const degrees: number =
    sine <= ALIGNED && cosine > 0
      ? 0
      : (Math.atan2(sine, cosine) * 180) / Math.PI;
  return { cross, sine, degrees };
}

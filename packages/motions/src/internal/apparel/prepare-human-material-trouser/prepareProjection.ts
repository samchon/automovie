import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Projection } from "./Projection";

/** Read the cloth corridor's radial and axial coordinates. */
export function prepareProjection(
  origin: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  edge: IAutoMovieVector3,
): Projection {
  const vector: typeof AutoMovieCoreVector3 = AutoMovieCoreVector3;
  const x: IAutoMovieVector3 = vector.normalize(
    vector.addScaled(edge, axis, -vector.dot(edge, axis)),
  );
  const y: IAutoMovieVector3 = vector.cross(axis, x);
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const relative: IAutoMovieVector3 = vector.subtract(point, origin);
    return {
      x: vector.dot(relative, x),
      y: vector.dot(relative, y),
      z: vector.dot(relative, axis),
    };
  };
}

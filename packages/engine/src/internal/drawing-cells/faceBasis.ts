import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFaceBasisResult } from "./IFaceBasisResult";
import { create as createVector3 } from "../vectors/vector3/create";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";

/*
 * Two unit axes spanning the plane whose unit normal is given.
 */
export function faceBasis(normal: IAutoMovieVector3): IFaceBasisResult {
  const seed: IAutoMovieVector3 =
    Math.abs(normal.x) < 0.9
      ? createVector3(1, 0, 0)
      : createVector3(0, 1, 0);
  const right: IAutoMovieVector3 = normalizeVector3(
    crossVector3(seed, normal),
  );
  return { right, up: crossVector3(normal, right) };
}

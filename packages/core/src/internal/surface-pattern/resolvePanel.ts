import type {
  IAutoMoviePatternFaceFrame,
  IAutoMoviePatternPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import type { IResolvedPanel } from "./IResolvedPanel";
import { unitAxis } from "./unitAxis";

/*
 * Validate one frame and anchor against the approximate orthonormality
 * tolerance.
 */
export function resolvePanel(
  anchor: IAutoMoviePatternPoint,
  frame: IAutoMoviePatternFaceFrame,
  label: string,
): IResolvedPanel {
  const u: IAutoMovieVector3 = unitAxis(frame.u, `${label} u`);
  const v: IAutoMovieVector3 = unitAxis(frame.v, `${label} v`);
  if (Math.abs(dot(u, v)) > 1e-6)
    throw new Error(`${label} axes must be perpendicular`);
  return {
    anchor,
    origin: frame.origin,
    u,
    v,
    normal: cross(u, v),
  };
}

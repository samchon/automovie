import type { IAutoMovieProfilePoint } from "@automovie/interface";

import type { IModelArc } from "./IModelArc";

/** An elliptic arc's steps and the ellipse its corners lie on. */
export interface IModelArcReading extends IModelArc {
  /** Semi-axes of the ellipse through the corners, metres. */
  readonly radii: IAutoMovieProfilePoint;
}

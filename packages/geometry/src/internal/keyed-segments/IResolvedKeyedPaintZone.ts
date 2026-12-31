import type { IAutoMovieModelElement, IAutoMovieVector2 } from "@automovie/interface";

/** Resolved extrusion side-face paint zone bound to its exact segment key. */
export interface IResolvedKeyedPaintZone {
  readonly id: string;
  readonly segment: string;
  readonly points: readonly IAutoMovieVector2[];
  readonly material?: string;
  readonly color?: IAutoMovieModelElement["color"];
}

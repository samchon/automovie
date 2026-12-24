import type { IAutoMovieConstructionPatch } from "@automovie/interface";

import type { IAutoMovieSurfacePatch } from "../../geometry/surface/IAutoMovieSurfacePatch";

/** A patch's curve read on its face, in the order the author gave. */
export interface IPatchBoundaryCurve {
  /** Index of the face in the body. */
  face: number;

  /** Which side of the curve the face keeps. */
  kind: "hole" | "start" | "end";

  /** Chart points of the samples, phase unwrapped. */
  chart: [number, number][];

  /** The samples as a boundary of the patch, which lies on its left. */
  segments: IAutoMovieSurfacePatch.IBoundarySegment[];

  /** Whether the segments run against the samples. */
  reversed: boolean;

  /** The author's curve. */
  readonly source: IAutoMovieConstructionPatch.IEnd | IAutoMovieConstructionPatch.ILoop;
}

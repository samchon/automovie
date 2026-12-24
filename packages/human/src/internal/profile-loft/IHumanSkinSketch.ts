import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

/** A sketched part of a person's skin, in millimetres: left, up and forward. */
export interface IHumanSkinSketch extends AutoMovieGeometryLoftAssembly.ISketch {
  /** Half the breadth of the part where it joins its neighbour. A part without it gives no measure to a join. */
  readonly half?: number;
}

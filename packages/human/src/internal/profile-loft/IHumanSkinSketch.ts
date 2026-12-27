import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

/**
 * A sketched part of a person's skin, in millimetres: left, up and forward. A
 * paired part is drawn as a left one. The right one of a person whose sides differ
 * has a name that ends in `.right`, and is drawn in the mirror.
 */
export interface IHumanSkinSketch extends AutoMovieGeometryLoftAssembly.ISketch {
  /** Measured place of the sternal notch in bones, before the assembly gives the turn its shared address. */
  readonly suprasternale?: number;
  /** Half the breadth of the part where it joins its neighbour. A part without it gives no measure to a join. */
  readonly half?: number;
}

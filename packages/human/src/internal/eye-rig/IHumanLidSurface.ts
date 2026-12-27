import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";

/** Material support of a triangulated eyelid and the constraint it carries. */
export interface IHumanLidSurface {
  /** All vertices read by the projection, including canthi beyond the globe band. */
  vertices: ReadonlySet<number>;

  /**
   * Vertices of the lids' edges that a projection so far left inside the globe. Where the shapes of
   * this side are reflected from the other one, the vertices across are added here.
   */
  pierced: Set<number>;

  /** Place both margins and the adjoining surfaces on a turned globe. */
  project(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: (x: number, y: number, z: number) => number,
    closure: number,
    pitch: number,
    carried: ReadonlyMap<number, IHumanLidShift>,
  ): void;

  /**
   * Harmonically extend a direct outer-face channel into the orbital skin
   * patch with zero displacement on the anterior lid shelf and C¹ zero slope
   * at both boundaries.
   */
  extend(
    carried: ReadonlyMap<number, AutoMovieVector3Tuple>,
  ): Map<number, AutoMovieVector3Tuple>;
}

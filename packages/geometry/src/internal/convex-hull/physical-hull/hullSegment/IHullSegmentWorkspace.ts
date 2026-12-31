import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";

/**
 * Four support records and two alternating simplices, reused per solve.
 *
 * Godot's GJK uses the same bounded arrangement
 * (modules/godot_physics_3d/gjk_epa.cpp, struct GJK); here it serves ordered
 * Ericson projections.
 *
 * @reference [Godot](https://github.com/godotengine/godot): the bounded set of
 * simplices
 */
export interface IHullSegmentWorkspace {
  supports: IHullSegmentVertex[];
  first: IHullSegmentSimplex;
  second: IHullSegmentSimplex;
  face: IHullSegmentSimplex;
  triangleWeights: Float64Array;
  direction: IAutoMovieVector3;
  ray: IAutoMovieVector3;
  measure: IAutoMovieVector3;
}

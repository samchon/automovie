import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { Harmonic } from "./Harmonic";
import type { IHarmonic } from "./IHarmonic";

/**
 * Factor the Rodrigues dot product into constant, cosine and sine terms.
 *
 * [Godot Basis::set_axis_angle](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/core/math/basis.cpp#L841)
 * uses the same decomposition in matrix form.
 */
export function prepareHarmonic(
  u: IAutoMovieVector3,
): (n: IAutoMovieVector3) => IHarmonic {
  return (n: IAutoMovieVector3): IHarmonic => {
    const axial: number = AutoMovieEngineVector3.dot(n, u);
    return (x: IAutoMovieVector3): Harmonic => {
      const along: number = axial * AutoMovieEngineVector3.dot(u, x);
      return [
        along,
        AutoMovieEngineVector3.dot(n, x) - along,
        -AutoMovieEngineVector3.dot(n, AutoMovieEngineVector3.cross(u, x)),
      ];
    };
  };
}

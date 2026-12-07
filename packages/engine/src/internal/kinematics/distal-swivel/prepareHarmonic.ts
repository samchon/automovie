import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross, dot } from "../../vectors/vector3";
import type { IHarmonic } from "./IHarmonic";

/**
 * Prepare one direction's harmonic about an axis.
 *
 * `n . T(u, -r) x = alpha + beta cos r + gamma sin r`, by Rodrigues.
 */
export function prepareHarmonic(
  n: IAutoMovieVector3,
  u: IAutoMovieVector3,
): IHarmonic {
  const onAxis: number = dot(n, u);
  return (x: IAutoMovieVector3): [number, number, number] => {
    const alpha: number = onAxis * dot(u, x);
    return [
      alpha,
      dot(n, x) - alpha,
      -dot(n, cross(u, x)),
    ];
  };
}

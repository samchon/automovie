import type { IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

/*
 * A broken present source is an error, never a request for legacy coefficient
 * geometry.
 */
export function read(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): readonly [number, number, number] {
  const radius: readonly [number, number, number] =
    AutoMovieEngineViewConic.radius(curve, phi);
  return radius;
}

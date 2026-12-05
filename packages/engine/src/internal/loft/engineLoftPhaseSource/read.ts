import type { IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

/**
 * Read a conic curve's radius jet at a phase.
 *
 * A broken source throws rather than falling back to coefficient geometry.
 */
export function read(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): readonly [number, number, number] {
  const radius: readonly [number, number, number] =
    AutoMovieEngineViewConic.radius(curve, phi);
  return radius;
}

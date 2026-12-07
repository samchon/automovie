import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A limb chain's four bar lengths, from its five joints.
 */
export function segmentsEquineLibertyRows(
  chain: readonly IAutoMovieVector3[],
): readonly number[] {
  return [0, 1, 2, 3].map((k: number): number =>
    AutoMovieEngineVector3.distance(chain[k]!, chain[k + 1]!),
  );
}

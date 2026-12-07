import type { IAutoMovieMatrix4 } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { compose } from "../matrix/matrix4/compose";
import { decompose } from "../matrix/matrix4/decompose";
import { normalize } from "../rotation/quaternion/normalize";
import { MATRIX_ROUND_TRIP_EPSILON } from "./MATRIX_ROUND_TRIP_EPSILON";

/*
 * Whether a world matrix carries more than a position, rotation, and scale.
 */
export function cannotRepresentWorldTrs(world: number[]): boolean {
  // Composing finite local scales can overflow binary64.
  if (world.some(overflowsBinary64)) return true;
  const decomposed: IAutoMovieMatrix4.IDecomposeResult =
    decompose(world);
  const recomposed: number[] = compose(
    decomposed.position,
    normalize(decomposed.rotation),
    decomposed.scale,
  );
  let magnitude: number = 1;
  let difference: number = 0;
  for (let column: number = 0; column < 3; ++column)
    for (let row: number = 0; row < 3; ++row) {
      const index: number = column * 4 + row;
      if (overflowsBinary64(recomposed[index]!))
        return true;
      magnitude = Math.max(magnitude, Math.abs(world[index]!));
      difference = Math.max(
        difference,
        Math.abs(world[index]! - recomposed[index]!),
      );
    }
  return difference > magnitude * MATRIX_ROUND_TRIP_EPSILON;
}

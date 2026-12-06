import type { IAutoMovieVector3 } from "@automovie/interface";
import { addScaled as addScaledVector3 } from "../vectors/vector3/addScaled";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";

/**
 * The free directions and the locked ones that complete them to a basis.
 */
export function completeReadXpbdJointDirections(
  free: readonly IAutoMovieVector3[],
  locked: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  if (free.length === 2)
    return [
      ...free,
      normalizeVector3(
        crossVector3(free[0]!, free[1]!),
      ),
    ];
  if (free.length === 1) {
    const f: IAutoMovieVector3 = normalizeVector3(free[0]!);
    const l: IAutoMovieVector3 = normalizeVector3(
      addScaledVector3(
        locked[0]!,
        f,
        -dotVector3(locked[0]!, f),
      ),
    );
    return [free[0]!, l, crossVector3(f, l)];
  }
  return [...free, ...locked];
}

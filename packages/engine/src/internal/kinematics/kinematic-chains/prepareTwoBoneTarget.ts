import type { IAutoMovieTwoBoneIK, IAutoMovieVector3 } from "@automovie/interface";

import { prepareSolveTwoBoneIK } from "../../two-bone-reach/prepareSolveTwoBoneIK";
import { length, normalize, subtract } from "../../vectors/vector3";
import type { ITwoBoneSource } from "./ITwoBoneSource";
import type { ITwoBoneTarget } from "./ITwoBoneTarget";

/**
 * Prepare a target's triangle data against one source.
 *
 * Null for a target at the root, checked before the scalar solver's length
 * and distance checks.
 */
export function prepareTwoBoneTarget(
  source: ITwoBoneSource,
): (point: IAutoMovieVector3) => ITwoBoneTarget | null {
  const solve: (distance: number) => IAutoMovieTwoBoneIK =
    prepareSolveTwoBoneIK(source.l1, source.l2);
  return (point: IAutoMovieVector3): ITwoBoneTarget | null => {
    const reach: IAutoMovieVector3 = subtract(
      point,
      source.root,
    );
    const dist: number = length(reach);
    if (dist < 1e-6) return null;
    const axis: IAutoMovieVector3 = normalize(reach);

    return { point, axis, lift: solve(dist).lift };
  };
}

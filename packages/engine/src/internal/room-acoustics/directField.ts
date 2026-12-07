import type {
  IAutoMovieAcousticReceiver,
  IAutoMovieAcousticSource,
} from "@automovie/interface";

import { ANALYSIS_EPSILON } from "../analysis-run/ANALYSIS_EPSILON";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";

/*
 * Sum precomputed source power times directivity over 4_pi_r^2 at one receiver,
 * refusing distances at or below 1e-12 metres. Typed admitted positions and
 * matching source/power order are premises; intermediate overflow or underflow
 * is not repaired.
 *
 * One source scan reuses the study's powers and retains only a scalar
 * accumulator; the caller owns the borrowed lists and handles nonfinite derived
 * levels.
 */
export function directField(
  sources: readonly IAutoMovieAcousticSource[],
  powers: readonly number[],
  receiver: IAutoMovieAcousticReceiver,
): number {
  let energy: number = 0;
  sources.forEach((source: IAutoMovieAcousticSource, index: number): void => {
    const distance: number = length(
      subtract(receiver.position, source.position),
    );
    if (distance <= ANALYSIS_EPSILON)
      throw new Error(
        `acoustic receiver "${receiver.id}" sits on source "${source.id}", where the inverse square law has no value`,
      );
    energy +=
      (powers[index]! * source.directivity) /
      (4 * Math.PI * distance * distance);
  });
  return energy;
}

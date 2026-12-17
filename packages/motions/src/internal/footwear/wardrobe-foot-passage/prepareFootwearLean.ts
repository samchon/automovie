import { AutoMovieCoreMath } from "@automovie/core";

import { wardrobeFootAngleResolution } from "../wardrobeFootAngleResolution";
import type { IFootwearLean } from "./IFootwearLean";

/** Prepare one supported reach extremum shared by both reach tiers. */
export function prepareFootwearLean(
  distance: (pitch: number) => number,
  limit: number,
  preferred: number,
): IFootwearLean {
  const atLimit: number = distance(limit);
  const terminal: AutoMovieCoreMath.IBracketedMinimumResult = {
    at: limit,
    value: atLimit,
  };
  // Deep flexion can carry the shoulder past the wrist. The two reach tiers
  // share that extremum but still take full lean where their own bound fits.
  const interior: AutoMovieCoreMath.IBracketedMinimumResult =
    atLimit > preferred && limit > 0
      ? AutoMovieCoreMath.bracketedMinimum(distance, 0, limit, 0.001)
      : terminal;
  const nearest: AutoMovieCoreMath.IBracketedMinimumResult =
    interior.value < atLimit ? interior : terminal;
  return {
    nearest,
    fit: (reach, shallow): number => {
      const pitch: number = atLimit > reach ? nearest.at : limit;
      if (!shallow || pitch <= 0) return pitch;
      if (distance(0) <= reach) return 0;
      return AutoMovieCoreMath.bracketedBisection(
        (angle) => distance(angle) > reach,
        0,
        pitch,
        wardrobeFootAngleResolution(pitch),
      );
    },
  };
}

import { AutoMovieEngineMath } from "@automovie/engine";
import { WARDROBE_FOOT_BISECTIONS } from "../WARDROBE_FOOT_BISECTIONS";

import type { IFootwearLean } from "./IFootwearLean";

/** Prepare one supported reach extremum shared by both reach tiers. */
export function prepareFootwearLean(
  distance: (pitch: number) => number,
  limit: number,
  preferred: number,
): IFootwearLean {
  const atLimit: number = distance(limit);
  const terminal: AutoMovieEngineMath.IBracketedMinimumResult = {
    at: limit,
    value: atLimit,
  };
  // Deep flexion can carry the shoulder past the wrist. The two reach tiers
  // share that extremum but still take full lean where their own bound fits.
  const interior: AutoMovieEngineMath.IBracketedMinimumResult =
    atLimit > preferred && limit > 0
      ? AutoMovieEngineMath.bracketedMinimum(distance, 0, limit, 0.001)
      : terminal;
  const nearest: AutoMovieEngineMath.IBracketedMinimumResult =
    interior.value < atLimit ? interior : terminal;
  return {
    nearest,
    fit: (reach, shallow): number => {
      let pitch: number = atLimit > reach ? nearest.at : limit;
      if (!shallow) return pitch;
      if (distance(0) <= reach) return 0;
      let low: number = 0;
      for (let k: number = 0; k < WARDROBE_FOOT_BISECTIONS; ++k) {
        const middle: number = (low + pitch) / 2;
        if (distance(middle) <= reach) pitch = middle;
        else low = middle;
      }
      return pitch;
    },
  };
}

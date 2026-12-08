import type { IAutoMovieOpeningProfile } from "@automovie/interface";

import { OPENING_BULGE_EPSILON } from "./OPENING_BULGE_EPSILON";

export function openingHasArc(profile: IAutoMovieOpeningProfile): boolean {
  return (profile.bulges ?? []).some(
    (bulge: number): boolean =>
      Math.abs(bulge) > OPENING_BULGE_EPSILON,
  );
}

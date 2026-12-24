import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";

import { roundSegments } from "../model-form/roundSegments";

/**
 * Flat sides of each level's limbs. A level is as thick as its share of the level
 * that bears it or, where a fork carries that one on, as what is left at its end.
 *
 * Thin limbs come by the thousand and are shaded round, so the error alone counts
 * and not how sharply their sides meet.
 */
export function growthSides(
  { levels, radius, habit }: IAutoMovieModelShapeGrowth,
): number[] {
  let thickest: number = radius;
  return levels.map(({ sides, radius: share }, i): number => {
    const bearer = levels[i - 1];
    if (bearer)
      thickest *= Math.max(bearer.bears?.count ? share : 0, habit === "fork" ? 1 - bearer.taper : 0);
    return sides ?? roundSegments(thickest, 360, { turn: 90 });
  });
}

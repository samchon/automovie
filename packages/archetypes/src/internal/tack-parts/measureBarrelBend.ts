import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * The round shoulder of the barrel's outline on the left.
 *
 * The outline is a stadium, so between its two half circles it is straight: upright flanks on
 * a deep barrel and a level back and belly on a wide one.
 */
export function measureBarrelBend({
  barrel: { axis, radius, level, upright },
}: Pick<IQuadrupedFigure, "barrel">): {
  /** Centre of the bend beside the median plane and over the floor. */
  readonly beside: IStandingBodies.Measure;
  readonly height: IStandingBodies.Measure;
  readonly radius: IStandingBodies.Measure;

  /** Half the length of an upright flank, and of the level back. */
  readonly upright: IStandingBodies.Measure;
  readonly level: IStandingBodies.Measure;
} {
  return {
    beside: level,
    height: MEASURE.plus(axis, upright),
    radius,
    upright,
    level,
  };
}

import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * The round shoulder of the barrel's outline on the left.
 *
 * The outline is a stadium, so between its two half circles it is straight: upright flanks on
 * a deep barrel and a level back and belly on a wide one.
 */
export function measureBarrelBend({
  barrel: { across, along, axis, shape },
}: Pick<IQuadrupedFigure, "barrel">): {
  /** Centre of the bend beside the median plane and over the floor. */
  readonly beside: IStandingBodies.Measure;
  readonly height: IStandingBodies.Measure;
  readonly radius: IStandingBodies.Measure;

  /** Half the length of an upright flank, and of the level back. */
  readonly upright: IStandingBodies.Measure;
  readonly level: IStandingBodies.Measure;
} {
  const upright: IStandingBodies.Measure = shape === "deep" ? M.less(along, across) : 0;
  const level: IStandingBodies.Measure = shape === "wide" ? M.less(across, along) : 0;
  return {
    beside: level,
    height: M.plus(axis, upright),
    radius: shape === "wide" ? along : across,
    upright,
    level,
  };
}

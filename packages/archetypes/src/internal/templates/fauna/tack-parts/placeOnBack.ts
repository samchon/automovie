import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** A place on the trunk from the top of the back over the saddle's middle, metres. */
export function placeOnBack(
  { back, saddle }: Pick<IQuadrupedFigure, "back" | "saddle">,
  x: IStandingBodies.Measure,
  y: IStandingBodies.Measure,
  z: IStandingBodies.Measure,
): IStandingBodies.Point {
  return [x, MEASURE.plus(back, y), MEASURE.plus(saddle, z)];
}

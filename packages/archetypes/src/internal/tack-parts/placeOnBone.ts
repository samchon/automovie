import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * A place at the far end of the neck or the head of a standing animal, in the coordinates of
 * the model.
 *
 * @param offset From that end along the model's axes, metres.
 */
export function placeOnBone(
  { barrel, neckRoot, neck, head }: IQuadrupedFigure,
  bone: "neckRoot" | "neck" | "head",
  offset: IStandingBodies.Point,
): IStandingBodies.Point {
  const bars: readonly IQuadrupedFigure.IBar[] =
    bone === "neckRoot" ? [] : bone === "neck" ? [neck] : [neck, head];
  return [
    offset[0],
    MEASURE.plus(
      neckRoot,
      ...bars.map(({ length, lean }) => MEASURE.times(length, MEASURE.cosine(lean))),
      offset[1],
    ),
    MEASURE.plus(
      MEASURE.times(0.5, barrel.trunk),
      ...bars.map(({ length, lean }) => MEASURE.times(length, MEASURE.sine(lean))),
      offset[2],
    ),
  ];
}

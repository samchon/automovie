import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/*
 * The steps of the additive recurrence by the number of components (Roberts
 * 2018, "The unreasonable effectiveness of quasirandom sequences"): the
 * inverse golden ratio for one component, the powers of the inverse plastic
 * constant for two and the powers of the inverse root of `x^4 = x + 1` for
 * three.
 */
const HUMAN_VARIATION_DRAW_ALPHA: readonly (readonly number[])[] = [
  [],
  [0.6180339887498949],
  [1 / 1.324717957244746, 1 / 1.324717957244746 ** 2],
  [
    1 / 1.2207440846057596,
    1 / 1.2207440846057596 ** 2,
    1 / 1.2207440846057596 ** 3,
  ],
];

/*
 * The uniform values of one repeat of a slot.
 * Parameter count: The slot's number of components, 1 to 3.
 * Returns: The reader, from the slot's stream and the repeat's index, of one
 * value in [0, 1) per component.
 */
export function prepareHumanVariationDrawUniforms(
  count: 1 | 2 | 3,
): (draws: IAutoMovieMotionHumanActionContext.ISeries) => number[] {
  const alphas: readonly number[] = HUMAN_VARIATION_DRAW_ALPHA[count]!;
  return (draws: IAutoMovieMotionHumanActionContext.ISeries): number[] =>
    alphas.map((alpha: number, c: number): number => {
      const value: number = draws.random.float(c) + draws.index * alpha;
      return value - Math.floor(value);
    });
}

/* Two authored surface coordinates drawn uniformly over a disc. */
export function drawHumanVariationDisc(
  series: IAutoMovieMotionHumanActionContext.ISeries,
  radius: number,
): readonly [number, number] {
  const [radial, angular] = prepareHumanVariationDrawUniforms(2)(series);
  const distance: number = radius * Math.sqrt(radial!);
  const angle: number = 2 * Math.PI * angular!;
  return [distance * Math.cos(angle), distance * Math.sin(angle)];
}

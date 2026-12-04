import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_VARIATION_DRAW_TRUNCATE } from "../../internal/seeded-variation/HUMAN_VARIATION_DRAW_TRUNCATE";
import { prepareHumanVariationDrawUniforms } from "../../internal/seeded-variation/prepareHumanVariationDrawUniforms";

/*
 * A point of the disc of `TRUNCATE` spreads under a standard normal on each
 * axis.
 * Parameter draws: The slot's stream and the repeat's index.
 * Returns: Two coordinates in spreads, at most `TRUNCATE` from the origin.
 */
export function humanVariationDrawDisc(
  draws: IAutoMovieMotionHumanActionContext.ISeries,
): [number, number] {
  const [u, v] = UNIFORMS(draws) as [number, number];
  const cut: number = 1 - Math.exp(-(HUMAN_VARIATION_DRAW_TRUNCATE ** 2) / 2);
  const radius: number = Math.sqrt(-2 * Math.log(1 - u * cut));
  return [
    radius * Math.cos(2 * Math.PI * v),
    radius * Math.sin(2 * Math.PI * v),
  ];
}

/*
 * The two uniforms of a point.
 */
const UNIFORMS: ReturnType<typeof prepareHumanVariationDrawUniforms> =
  prepareHumanVariationDrawUniforms(2);

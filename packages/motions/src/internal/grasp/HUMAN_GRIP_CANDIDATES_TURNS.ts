import type { IAutoMovieAffordance } from "@automovie/interface";

import { HUMAN_GRIP_CANDIDATES_STEP } from "./HUMAN_GRIP_CANDIDATES_STEP";

/**
 * The turns about the wrapped axis a grip is taken at, degrees, by its
 * declared symmetry: any side of a round grip, in steps of `STEP`; the two
 * sides of a half-symmetric one; only the declared side of the rest.
 */
export const HUMAN_GRIP_CANDIDATES_TURNS: Readonly<
  Record<NonNullable<IAutoMovieAffordance["symmetry"]>, readonly number[]>
> = {
  round: Array.from(
    { length: 360 / HUMAN_GRIP_CANDIDATES_STEP },
    (_: unknown, i: number): number => -180 + HUMAN_GRIP_CANDIDATES_STEP * i,
  ),
  half: [0, 180],
  none: [0],
};

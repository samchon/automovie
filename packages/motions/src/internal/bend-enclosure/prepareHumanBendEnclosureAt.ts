import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_DEGREES } from "./HUMAN_BEND_ENCLOSURE_DEGREES";

/**
 * A sinusoid's value at a parameter, degrees.
 *
 * @param f The sinusoid.
 *
 * @returns The reader of its value at a parameter, degrees.
 */
export function prepareHumanBendEnclosureAt(
  f: IAutoMovieSwivelArcs.ISinusoid,
): (angle: number) => number {
  const { a, b, c }: IAutoMovieSwivelArcs.ISinusoid = f;
  return (angle: number): number => {
    const turn: number = angle / HUMAN_BEND_ENCLOSURE_DEGREES;
    return a + b * Math.cos(turn) + c * Math.sin(turn);
  };
}

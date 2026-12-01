import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_DEGREES } from "./HUMAN_BEND_ENCLOSURE_DEGREES";

/*
 * A sinusoid's value at a parameter, degrees.
 * Parameter f: The sinusoid.
 * Parameter angle: The parameter, degrees.
 * Returns: Its value.
 */
export function humanBendEnclosureAt(f: IAutoMovieSwivelArcs.ISinusoid, angle: number): number {
  const turn: number = angle / HUMAN_BEND_ENCLOSURE_DEGREES;
  return f.a + f.b * Math.cos(turn) + f.c * Math.sin(turn);
}

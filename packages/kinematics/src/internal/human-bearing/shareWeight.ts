import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBorneSeat } from "./IBorneSeat";

/**
 * Divide the weight of a body at rest between what holds it up.
 *
 * The moments about each support balance, so on two supports each one takes the
 * part by which the mass centre lies nearer to it. The floor under the heels and
 * the middle of the bearers are such a pair, and two bearers are another one.
 *
 * @param centre The mass centre of the borne body.
 * @returns The share of each bearer and that of the floor, null where two
 *   supports stand over one point and statics leaves their shares open.
 */
export function shareWeight(
  centre: Vector, { points, heels }: Pick<IBorneSeat.IPlace, "points" | "heels">,
): { bearers: readonly number[]; floor: number } | null {
  /** The part that the first of two supports takes. */
  function part(first: Vector, second: Vector): number | null {
    const line: Vector = { ...V.subtract(first, second), y: 0 };
    const square: number = V.dot(line, line);
    return square > 0 ? Math.min(1, Math.max(0, V.dot(V.subtract(centre, second), line) / square)) : null;
  }
  const [first, second] = points;
  const borne: number | null = heels ? part(second ? V.scale(V.add(first!, second), 0.5) : first!, heels) : 1;
  const split: number | null = second ? part(first!, second) : 1;
  if (borne === null || split === null) return null;
  return { bearers: second ? [borne * split, borne * (1 - split)] : [borne], floor: 1 - borne };
}

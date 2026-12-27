import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanNeck } from "../limb/IHumanNeck";

/** Directions from the side to the front between which the outline of the neck runs straight. */
const TURNS: readonly number[] = Array.from({ length: 13 }, (_, i) => 7.5 * i);
/** Places between which a height is looked for, and the share of the neck's length to which it is found, a tenth of a millimetre. */
const PLACES: readonly [low: number, high: number] = [0, 2];
/**
 * Read how far aside the skin of a neck lies at a height.
 *
 * @param up Height, in millimetres.
 * @returns The way aside for each way ahead. It is 0 before the front of the neck, and that of the side behind the side.
 */
export function besideHumanNeck(
  neck: IHumanNeck,
  up: number,
): (
  ahead: number,
) => number {
  const outline: AutoMovieVector3Tuple[] = TURNS.flatMap((turn) => {
    const over = (place: number): number => neck.at(place, turn)[1] - up;
    // The neck ends on the shoulders and on the breastbone.
    if (over(PLACES[0]) >= 0 || over(PLACES[1]) <= 0) return [];
    return [neck.at(AutoMovieGeometryMath.bracketedRoot(over, ...PLACES, EXACT), turn)];
  });
  return (ahead) => {
    const i: number = outline.findIndex(([, , z]) => z > ahead);
    if (i < 0) return 0;
    if (i === 0) return outline[0]![0];
    const [[a, , from], [b, , to]] = [outline[i - 1]!, outline[i]!];
    return a + (b - a) * (ahead - from) / (to - from);
  };
}

const EXACT: number = 1e-3;

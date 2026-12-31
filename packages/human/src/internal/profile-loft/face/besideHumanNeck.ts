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
  precision: number = 1,
): (
  ahead: number,
) => number {
  const outline: AutoMovieVector3Tuple[] = TURNS.flatMap((turn) => {
    const lowPoint: AutoMovieVector3Tuple = neck.at(PLACES[0], turn);
    const low: number = lowPoint[1] - up;
    // The neck ends on the shoulders and on the breastbone.
    if (low >= 0) return [];
    const highPoint: AutoMovieVector3Tuple = neck.at(PLACES[1], turn);
    const high: number = highPoint[1] - up;
    if (high <= 0) return [];
    let lastPlace: number = PLACES[1];
    let lastPoint: AutoMovieVector3Tuple = highPoint;
    const root: number = AutoMovieGeometryMath.bracketedRoot((place) => {
      if (place === PLACES[0]) return low;
      if (place === PLACES[1]) return high;
      lastPlace = place;
      lastPoint = neck.at(place, turn);
      return lastPoint[1] - up;
    }, ...PLACES, EXACT * precision);
    return [lastPlace === root ? lastPoint : neck.at(root, turn)];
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

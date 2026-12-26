import { AutoMovieGeometryIllinois } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/** Directions between two trials, in degrees. */
const TURN: number = 3;
/** The height is met this closely, in millimetres. */
const LEVEL: number = 1e-3;
const ROUNDS: number = 30;

/**
 * Left side neck point: the skin farthest to the side at its height.
 *
 * The sides narrow by more than they rise, so a section that leans is widest at another height than the point has.
 *
 * @param places Height of the point in millimetres and the two places between which it lies.
 * @param otherwise What stands where no skin of the left side has that height.
 */
export function findHumanNeckSide(
  at: IHumanLimbTube["at"], { sideNeck, low, high }: { readonly sideNeck: number; readonly low: number; readonly high: number },
  otherwise: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const read = (turn: number): AutoMovieVector3Tuple | null => {
    const level: number | null = AutoMovieGeometryIllinois.root((place) => at(place, turn)[1] - sideNeck, low, high, LEVEL, ROUNDS);
    return level === null ? null : at(level, turn);
  };
  let [side, best]: [AutoMovieVector3Tuple, number | null] = [otherwise, null];
  for (let turn: number = TURN - 90; turn < 90; turn += TURN) {
    const point: AutoMovieVector3Tuple | null = read(turn);
    if (point && point[0] > side[0]) [side, best] = [point, turn];
  }
  if (best === null) return side;
  // The side is so flat that the nearest trial may lie some millimetres before or behind its farthest point, and the tape's plane turns with it.
  const [before, after]: (AutoMovieVector3Tuple | null)[] = [read(best - TURN), read(best + TURN)];
  if (!before || !after) return side;
  const bend: number = before[0] - 2 * side[0] + after[0];
  return bend < 0 ? read(best + TURN * (before[0] - after[0]) / (2 * bend)) ?? side : side;
}

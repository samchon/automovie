import type { AutoMovieHumanTipDome } from "../../../generation/AutoMovieHumanTipDome";

type IStart = AutoMovieHumanTipDome.IStart;

export function start(reach: (station: number) => number, pole: number, share: number, least: number): IStart {
  if (share <= 0) throw new Error("tip dome: the share must be positive");
  if (pole <= least) throw new Error("tip dome: the pole must lie past the earliest start");
  function gap(station: number): number {
    const r: number = reach(station);
    if (r <= 0) throw new Error("tip dome: the reach at " + station + " mm is not positive");
    return pole - station - share * r;
  }
  if (gap(least) <= 0) return { from: least, held: true };
  let [low, high]: [number, number] = [least, pole];
  for (let k: number = 0; k < HALVINGS; ++k) {
    const middle: number = (low + high) / 2;
    if (gap(middle) > 0) low = middle;
    else high = middle;
  }
  return { from: (low + high) / 2, held: false };
}

/*
 * Halvings of the bracket: sixty take a bracket of a hundred millimetres under one unit of a double.
 */
const HALVINGS: number = 60;

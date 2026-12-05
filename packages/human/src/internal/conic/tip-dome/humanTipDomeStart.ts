import type { AutoMovieHumanTipDome } from "../../../generation/AutoMovieHumanTipDome";

type IStart = AutoMovieHumanTipDome.IStart;

/**
 * The station `from` with `pole - from = share x reach(from)`, between `least` and the pole.
 *
 * @param reach The section's mean reach by station, mm: positive and continuous from `least` to `pole`.
 * @param pole The pole's station, mm.
 * @param share The dome's length over the reach of the section it starts from.
 * @param least The earliest station the cap may start from, mm, such as the family's second knot.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Bisection on `g(s) = pole - s - share reach(s)`, which is negative at the pole (a positive reach) and, where the part is long enough, positive at `least`; halving finds a sign change between them, the only one wherever the reach grows toward the pole by less than `1 / share` a millimetre (it shrinks toward a digit's end). Premise: `reach` is continuous, as a family's field readers are.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One bracket and one loop.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A part too short for its dome is reported by `held`, not hidden; a nonpositive share or reach and a pole at or before `least` are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the equation solved, the units and what `held` means.
 * @evidence contracts/development/implementation.md#efficient-algorithms `HALVINGS` reads of the reach.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure solve coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanTipDomeStart(reach: (station: number) => number, pole: number, share: number, least: number): IStart {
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

/**
 * Halvings of the bracket: sixty take a bracket of a hundred millimetres under one unit of a double.
 */
const HALVINGS: number = 60;

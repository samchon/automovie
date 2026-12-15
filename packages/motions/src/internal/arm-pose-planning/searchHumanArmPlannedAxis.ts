import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IHumanArmPlannedAxisFound } from "./IHumanArmPlannedAxisFound";

/**
 * The admitted value of one axis nearest its preferred end: a discrete axis's
 * values in their order after the preferred one, which was read with every
 * axis at its preferred value; a range's found coarse to fine and refined to
 * its resolution. None where no value admits.
 *
 * A law reads it for its own one-axis choice judged by its own admission (a
 * stored item's depth in the hand, judged by the grip's contacts); the
 * preferred value itself is not read, since the caller reads it first.
 */
export function searchHumanArmPlannedAxis<Trial>(
  axis: IAutoMovieHumanLimbGoal.IAxis,
  admits: (value: number) => Trial | undefined,
): IHumanArmPlannedAxisFound<Trial> {
  let lays: number = 0;
  if ("values" in axis) {
    for (const value of axis.values.slice(1)) {
      ++lays;
      const trial: Trial | undefined = admits(value);
      if (trial !== undefined) return { value, trial, lays };
    }
    return { lays };
  }
  const span: number = axis.to - axis.from;
  if (span === 0) return { lays };
  const signs: number[] = axis.symmetric === true ? [1, -1] : [1];
  // Cap coarse discovery to a bounded dyadic bracket (at most 2^MAX_COARSE_LEVEL
  // intervals per side = 17..31 coarse probes across the span) before fine
  // bisection down to `axis.resolution`. This prevents O(span / resolution)
  // exhaustive sweeps (up to 4,096 full trajectory solves on fine angular axes)
  // when the entire axis is infeasible, while preserving exact resolution once
  // any feasible bracket is discovered (Boost/Brent bracket-and-bisect).
  for (let level: number = 0; level <= MAX_COARSE_LEVEL; ++level) {
    const step: number = Math.abs(span) / 2 ** level;
    if (level > 0 && step < axis.resolution) return { lays };
    // This level's new points: the odd multiples of the step (the far end
    // alone at the first level), nearest the preferred end first.
    const offsets: number[] = [];
    if (level === 0) offsets.push(1);
    else
      for (let k: number = 1; k < 2 ** level; k += 2)
        offsets.push(k / 2 ** level);
    for (const offset of offsets)
      for (const sign of signs) {
        // A periodic axis's two far ends are one value, read once.
        if (level === 0 && sign < 0 && axis.periodic === true) continue;
        const value: number = axis.from + sign * offset * span;
        ++lays;
        let kept: Trial | undefined = admits(value);
        if (kept === undefined) continue;
        // Its neighbour on the preferred side was refused (or is the
        // preferred end itself): bisect between the two.
        let refused: number =
          axis.from + sign * (offset - 1 / 2 ** level) * span;
        let admitted: number = value;
        while (Math.abs(admitted - refused) > axis.resolution) {
          const middle: number = (refused + admitted) / 2;
          ++lays;
          const trial: Trial | undefined = admits(middle);
          if (trial !== undefined) {
            admitted = middle;
            kept = trial;
          } else refused = middle;
        }
        return { value: admitted, trial: kept, lays };
      }
  }
  return { lays };
}

/** Maximum dyadic subdivision depth for coarse bracket discovery (16 intervals per side). */
const MAX_COARSE_LEVEL: number = 4;

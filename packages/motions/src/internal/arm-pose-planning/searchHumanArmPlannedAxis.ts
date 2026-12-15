import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IHumanArmPlannedAxisFound } from "./IHumanArmPlannedAxisFound";

/**
 * The admitted value of one axis nearest its preferred end: a discrete axis's
 * distinct values in their order after the preferred one, which was read with every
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
    if (axis.values.length === 1) return { lays };
    // The other axes are fixed for this search. An exact repeat is the
    // same candidate, including a repeat of the caller's preferred value.
    // Keep the sign of zero for readers that derive an angle with atan2.
    const seen: Set<number | "-0"> = new Set();
    for (const value of axis.values.slice()) {
      const key: number | "-0" = Object.is(value, -0) ? "-0" : value;
      if (seen.has(key)) continue;
      seen.add(key);
      if (seen.size === 1) continue;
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
    const divisions: number = 1 << level;
    const step: number = Math.abs(span) / divisions;
    if (level > 0 && step < axis.resolution) return { lays };
    // This level's new points: the odd multiples of the step (the far end
    // alone at the first level), nearest the preferred end first.
    for (let k: number = 1; k <= divisions; k += 2) {
      const offset: number = k / divisions;
      for (const sign of signs) {
        // A periodic axis's two far ends are one value, read once.
        if (level === 0 && sign < 0 && axis.periodic === true) continue;
        const value: number = axis.from + sign * offset * span;
        if (value === axis.from) continue;
        ++lays;
        let kept: Trial | undefined = admits(value);
        if (kept === undefined) continue;
        // Its neighbour on the preferred side was refused (or is the
        // preferred end itself): bisect between the two.
        let refused: number =
          axis.from + sign * (offset - 1 / divisions) * span;
        let admitted: number = value;
        while (Math.abs(admitted - refused) > axis.resolution) {
          const middle: number = (refused + admitted) / 2;
          if (middle === refused || middle === admitted) break;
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
  }
  return { lays };
}

/** Maximum dyadic subdivision depth for coarse bracket discovery (16 intervals per side). */
const MAX_COARSE_LEVEL: number = 4;

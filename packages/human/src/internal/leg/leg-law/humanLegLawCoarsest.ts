import { HUMAN_LEG_PRIOR_PRIOR } from "../leg-prior/HUMAN_LEG_PRIOR_PRIOR";

/** The prior's finest knot pitch, in leg lengths. */
export function humanLegLawCoarsest(): number {
  const s: readonly number[] = HUMAN_LEG_PRIOR_PRIOR.stations;
  let least: number = Infinity;
  for (let i: number = 1; i < s.length; i++)
    least = Math.min(least, s[i]! - s[i - 1]!);
  return least;
}

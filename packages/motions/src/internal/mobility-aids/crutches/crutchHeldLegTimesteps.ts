/*
 * Companion types of crutchHeldLeg.
 */
/*
 * The held leg's timesteps: the fold from the lift to the held pose cut into
 * TrajOpt's evenly spaced timesteps, its arm trajectories' eleven (Schulman
 * et al. 2013, RSS, section VI), the leg being one limb's chain as an arm is;
 * then the law's contact events after the held pose, each a timestep of its
 * own where the law puts it.
 * Parameter lifted: The second the leg leaves its bearing.
 * Parameter held: The second it is held.
 * Parameter events: The law's contact events, seconds.
 * Returns: The timesteps, ascending.
 */
export function crutchHeldLegTimesteps(
  lifted: number,
  held: number,
  events: readonly number[] = [],
): number[] {
  return [
    ...Array.from(
      { length: TIMESTEPS },
      (_: unknown, i: number): number =>
        lifted + ((held - lifted) * i) / (TIMESTEPS - 1),
    ),
    ...events.filter((t: number): boolean => t > held),
  ];
}

/*
 * TrajOpt's timestep count for an arm trajectory (Schulman et al. 2013, RSS,
 * section VI).
 */
const TIMESTEPS: number = 11;

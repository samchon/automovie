/**
 * How far past a change point the speed must go before the gait changes,
 * metres per second at the measured horses' height, scaled with the gait's
 * speeds. A gap is needed at all because a speed at a change point wavers,
 * and without one the gait would flicker between its two gaits every stride.
 * A provisional value: no measured difference between a horse's up and down
 * changes was found (searches for gait transition hysteresis in horses found
 * Griffin et al. 2004's speed steps, upward only; a 2013 quadruped
 * simulation, arXiv 1310.7568, reporting hysteresis without a horse's
 * measure; and Nauwelaerts et al.'s acceleration study, read at its abstract
 * only). Twice the 0.1 m/s a steady speed wavers by in the hysteresis spec.
 */
export const EQUINE_GAIT_HYSTERESIS: number = 0.2;

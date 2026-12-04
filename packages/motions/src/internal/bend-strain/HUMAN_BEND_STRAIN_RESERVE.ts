/**
 * The share of a range kept free at each end when a hand's turn is judged
 * (provisional): the place is solved once while the region then moves with the
 * head, so a turn that ends on a limit is lost a moment later.
 */
export const HUMAN_BEND_STRAIN_RESERVE: number = 0.1;

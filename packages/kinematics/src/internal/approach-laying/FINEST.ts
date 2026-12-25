/**
 * Width at which the search for a share or a lead ends, as a share of its whole.
 *
 * It is some 500 roundings of a number near 1, so the search ends before both of its ends
 * round to one, and what is left is far below anything that a movement shows.
 */
export const FINEST = 1e-13;

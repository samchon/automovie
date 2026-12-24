/**
 * Share by which a duration may miss the true one, 1 ms in 10 s.
 *
 * A search for a least duration ends within it. A limit that is passed counts as kept while
 * this much more time would keep it, so neither a search nor a finding begins for less.
 */
export const DURATION_CLOSENESS = 1e-4;

/**
 * Share of the sizes that one step adds up by which its result can be off, without a unit.
 *
 * To turn a vector, to cross two or to read a cubic takes fewer than 64 roundings of these sizes, each by at most
 * half of `EPSILON`.
 */
export const SPREAD_ROUNDING: number = 64 * Number.EPSILON;

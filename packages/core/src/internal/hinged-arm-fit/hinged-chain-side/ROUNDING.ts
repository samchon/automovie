/**
 * Below this a bound is lowered, deviation units: a hundred times the float
 * error of reading the same side term two ways (a few operations at 2^-53
 * relative on a term of at most 4), so the bound stays below every candidate it
 * bounds.
 */
export const ROUNDING: number = 1e-12;

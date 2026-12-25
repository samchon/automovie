/**
 * Binary64 rounding unit (`2^-53`) for Shewchuk (1997) adaptive predicates.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * constant, `src/util.js:1` at 4b3c7422fd (Unlicense / Public Domain)
 */
export const SHEWCHUK_EPSILON: number = 1.1102230246251565e-16;

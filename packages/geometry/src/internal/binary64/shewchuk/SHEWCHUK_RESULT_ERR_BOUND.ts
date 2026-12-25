import { SHEWCHUK_EPSILON } from "./SHEWCHUK_EPSILON";

/**
 * Error bound factor for Stage-C adaptive predicate estimation.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * constant, `src/util.js:3` at 4b3c7422fd (Unlicense / Public Domain)
 */
export const SHEWCHUK_RESULT_ERR_BOUND: number =
  (3 + 8 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;

import { SHEWCHUK_EPSILON } from "./SHEWCHUK_EPSILON";

/**
 * Error bound factor for Stage-C adaptive predicate estimation.
 *
 * Source: `mourner/robust-predicates@4b3c7422fd` (Unlicense / Public Domain),
 * `src/util.js:3`.
 */
export const SHEWCHUK_RESULT_ERR_BOUND: number =
  (3 + 8 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;

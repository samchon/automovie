import { SHEWCHUK_EPSILON } from "./SHEWCHUK_EPSILON";

/**
 * Error bound factor for Stage-C adaptive predicate estimation.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * error bound constant
 */
export const SHEWCHUK_RESULT_ERR_BOUND: number =
  (3 + 8 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;

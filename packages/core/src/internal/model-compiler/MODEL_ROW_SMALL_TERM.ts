/**
 * Greatest size of a coefficient that counts as zero: the default
 * `small_matrix_value` of HiGHS (`highs/lp_data/HighsOptions.h`), at or below
 * which `HPresolve::addToMatrix` (`highs/presolve/HPresolve.cpp`) removes a
 * summed entry.
 */
export const MODEL_ROW_SMALL_TERM: number = 1e-9;

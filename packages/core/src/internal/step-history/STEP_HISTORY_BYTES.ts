/**
 * The most bytes one simulation keeps in earlier states unless its caller
 * chooses. It trades memory for replay work and cannot change a state.
 */
export const STEP_HISTORY_BYTES: number = 64 * 1024 * 1024;

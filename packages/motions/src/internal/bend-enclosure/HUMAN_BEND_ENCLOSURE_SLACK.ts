/**
 * Degrees every enclosure is widened by: far above the fit's and the
 * decomposition's rounding (about 1e-12 degrees at `FLOOR`), far below any
 * strain a sweep compares.
 */
export const HUMAN_BEND_ENCLOSURE_SLACK: number = 1e-6;

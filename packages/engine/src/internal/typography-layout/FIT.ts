/*
 * Rounding allowance, metres, when a measured line is compared with the box:
 * far below any drawn feature, so a run that fits exactly is not refused for
 * the last bit of a product of decimal scales.
 */
export const FIT: number = 1e-9;

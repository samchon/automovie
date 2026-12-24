/**
 * Smallest normal binary64 number, 2^-1022.
 *
 * A shorter vector has lost the digits its direction needs. Every longer one
 * normalizes to full precision, whatever unit its author wrote it in.
 */
export const DIRECTION_MINIMUM: number = 2.2250738585072014e-308;

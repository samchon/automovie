/**
 * Squared-length gap from 1 inside which a direction is unit within 1e-6.
 *
 * (1 - 1e-6)^2 = 1 - 2e-6 + 1e-12 bounds it, less a margin far above
 * rounding.
 */
export const HALF_PLANE_UNIT_INSIDE: number = 1.99e-6;

/**
 * Squared-length gap from 1 beyond which a direction is not unit within 1e-6.
 *
 * (1 + 1e-6)^2 = 1 + 2e-6 + 1e-12 bounds it, plus the same margin.
 */
export const HALF_PLANE_UNIT_OUTSIDE: number = 2.01e-6;

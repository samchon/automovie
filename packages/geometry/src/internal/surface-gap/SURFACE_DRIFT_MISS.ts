/**
 * Share of the size of two parts and their gap by which their nearest place may lie aside.
 *
 * The gap changes with the square of that way over the size, and its search ends within `16 ε` of the size. So
 * the way is at most `√(32 ε)` of it.
 */
export const SURFACE_DRIFT_MISS: number = 8.5e-8;

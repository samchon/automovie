/*
 * Magnus coefficients for saturation vapour pressure over water, as published
 * by Sonntag: `a` is dimensionless and `b` is in degrees Celsius.
 *
 * These coefficients select the engine's fitted water-vapour-pressure
 * approximation, rather than an authored material or weather record; other
 * dew-point approximations use different coefficients.
 */
export const MAGNUS_A: number = 17.62;

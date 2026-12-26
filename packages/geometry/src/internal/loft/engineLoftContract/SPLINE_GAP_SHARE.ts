/**
 * Dimensionless least share of a station list's total span (`|s_last - s_0|`)
 * admitted between consecutive knots of a C2 natural spline.
 *
 * Because the natural cubic spline divides by knot gaps `h` and `h^2` (Burden
 * and Faires, Numerical Analysis, natural cubic spline), a minimum relative
 * gap of `1e-6` bounds the condition ratio between the shortest and total span
 * at `<= 1e6` (a micrometre on a metre span, a nanometre on a millimetre span)
 * across finite positive spans from `1e-100` to `1e100` where `h^2` stays in
 * the normal binary64 range.
 */
export const SPLINE_GAP_SHARE: number = 1e-6;

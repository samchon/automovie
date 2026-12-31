/**
 * Component limit for omitting point queries, in metres.
 *
 * For quaternion components at most one, the two cross products in
 * readRotatedVectorScalars bound a rotated component by 13 input magnitudes.
 * Adding the inverse translation gives 14. Both cylinder norms together
 * need less than 32, leaving a factor of two for rounding.
 */
export const OUTSIDE_LIMIT: number = Number.MAX_VALUE / 64;

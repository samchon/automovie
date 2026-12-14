/**
 * Smallest open-fire diameter, metres: `(1.5 / 7.5)²`, where the puffing
 * frequency `1.5 D^(−1/2)` reaches 7.5 Hz, the most the 1/120 s light key grid
 * resolves at 16 keys per period. Written as the literal 0.04 because the
 * floating-point square of 0.2 lies one unit in the last place above it.
 */
export const MIN_OPEN_DIAMETER: number = 0.04;

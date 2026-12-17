/**
 * An upper bound on the second derivative of one octave of 2D gradient noise
 * along any direction, for each cell squared.
 *
 * For a direction `e`, the corner at offset `d` with weight `W` adds at most
 * `|(e * W'' e) d + 2 (W' * e) e|`, because its gradient is a unit vector. The
 * sum of the four is bounded over the whole cell and every direction by the proof
 * in `GRADIENT_NOISE_2_CURVATURE.test.ts`, which covers both with boxes and adds
 * to the sum at each box's middle the most that it can change inside the box.
 */
export const GRADIENT_NOISE_2_CURVATURE: number = 14;

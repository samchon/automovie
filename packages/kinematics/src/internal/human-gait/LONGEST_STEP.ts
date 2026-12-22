/**
 * The longest step in hip heights.
 *
 * A step spans the leading hip's flexion and the trailing hip's extension, 28
 * and 20 degrees of a straight leg (Perry and Burnfield, Gait Analysis, 2nd
 * edition). It gives 0.75 m at a hip height of 0.93 m.
 */
export const LONGEST_STEP: number = Math.sin(28 * Math.PI / 180) + Math.sin(20 * Math.PI / 180);

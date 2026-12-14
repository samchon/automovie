/**
 * Lead before a grid step, in degrees, that makes its cell inside from it on.
 *
 * The closed form's interval of reached swings must begin this far before the
 * step: far above the interval's own margins (a sine widened by 1e-9 moves an
 * end up to 0.003 degrees beside a quarter turn), far under the grid's half
 * degree.
 */
export const COVERED: number = 0.01;

/**
 * The polynomial of a cubic Bézier axis from 0 to 1 through two controls, and
 * its slope.
 */
export interface ICubicBezierAxis {
  value: (s: number) => number;
  slope: (s: number) => number;
}

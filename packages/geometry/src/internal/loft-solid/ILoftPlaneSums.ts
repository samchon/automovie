/** Normal equations of some planes seen from a point: the upper half of the matrix by rows, and then the right side. */
export type ILoftPlaneSums = readonly [
  xx: number, xy: number, xz: number, yy: number, yz: number, zz: number, bx: number, by: number, bz: number,
];

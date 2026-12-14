/**
 * The relative determinant of the plan scatter below which the support points
 * are read as collinear. The ratio `det / (Sxx + Szz)²` is about the squared
 * ratio of the narrow to the wide plan spread, so this reads a support set
 * narrower than a millionth of its length as a line: far above rounding and
 * far below any real stance or wheel track.
 */
export const COLLINEAR: number = 1e-12;

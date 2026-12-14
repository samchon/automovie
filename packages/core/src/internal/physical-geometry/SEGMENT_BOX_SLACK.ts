/**
 * How far below the boxes' distance a segment-box bound lies, metres: far above
 * the rounding of the bound and of the exact distance readers at scene scale
 * (about a picometre at a kilometre), far below any distance a caller
 * compares.
 */
export const SEGMENT_BOX_SLACK: number = 1e-9;

/** The extrusion's two caps: outward normal sign and side of the mid-plane. */
export const PLANAR_REGION_CAPS: ReadonlyArray<
  readonly [outward: 1 | -1, side: 1 | -1]
> = [
  [1, 1],
  [-1, -1],
];

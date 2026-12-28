import type { ILoftPlaneSums } from "./ILoftPlaneSums";

/** Step from the point of some gathered planes to where they meet. The step along a held axis is given. */
export function solveLoftPlanes(
  sums: ILoftPlaneSums, held: readonly (number | null)[] = [null, null, null],
): number[] {
  let [xx, xy, xz, yy, yz, zz, bx, by, bz] = sums;
  const [hx, hy, hz] = held as readonly [number | null, number | null, number | null];
  if (hx !== null) {
    [by, bz] = [by - xy * hx, bz - xz * hx];
    [xx, xy, xz, bx] = [1, 0, 0, hx];
  }
  if (hy !== null) {
    [bx, bz] = [bx - xy * hy, bz - yz * hy];
    [yy, xy, yz, by] = [1, 0, 0, hy];
  }
  if (hz !== null) {
    [bx, by] = [bx - xz * hz, by - yz * hz];
    [zz, xz, yz, bz] = [1, 0, 0, hz];
  }
  // The inverse is the adjugate over the determinant, and both are symmetric.
  const [ca, cb, cc] = [yy * zz - yz * yz, xz * yz - xy * zz, xy * yz - xz * yy];
  const mixed: number = xy * xz - xx * yz;
  const size: number = xx * ca + xy * cb + xz * cc;
  return [
    (ca * bx + cb * by + cc * bz) / size,
    (cb * bx + (xx * zz - xz * xz) * by + mixed * bz) / size,
    (cc * bx + mixed * by + (xx * yy - xy * xy) * bz) / size,
  ];
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The bow's need at a second and its choice of side.
 */
/**
 * Prepare the least bow on each side that carries the swinging outline past
 * the standing one at a swing share: on the positive side the swinging
 * outline's lowest extent along `normal` at the standing one's highest, and
 * on the negative side the other way round, each over the bow's profile there
 * (`16 u^2 (1 - u)^2`). Where the outlines do not run alongside (their
 * extents along the swing do not overlap) no bow is needed on either side; at
 * a share with no bow, an outline not yet clear needs an infinite one.
 * Parameter fixed: The standing sole's outline.
 * Parameter normal: The horizontal unit the bow displaces along.
 * Returns: The reader of the positive and the negative side's bow, metres, by
 * the swinging sole's outline at no bow and the swing's share.
 */
export function prepareStaggerSwingBowNeed(
  fixed: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
): (
  outline: readonly IAutoMovieVector3[],
  u: number,
) => readonly [number, number] {
  const along: IAutoMovieVector3 = { x: normal.z, y: 0, z: -normal.x };
  const [aLo, aHi]: [number, number] = extent(fixed, normal);
  const [bLo, bHi]: [number, number] = extent(fixed, along);
  return (
    outline: readonly IAutoMovieVector3[],
    u: number,
  ): readonly [number, number] => {
    const [qLo, qHi]: [number, number] = extent(outline, along);
    if (qHi <= bLo || qLo >= bHi) return [-Infinity, -Infinity];
    const bump: number = 16 * u * u * (1 - u) * (1 - u);
    const [pLo, pHi]: [number, number] = extent(outline, normal);
    return [
      bump > 0 ? (aHi - pLo) / bump : aHi > pLo ? Infinity : 0,
      bump > 0 ? (pHi - aLo) / bump : pHi > aLo ? Infinity : 0,
    ];
  };
}

/*
 * The outline's extent along a horizontal axis.
 */
function extent(
  points: readonly IAutoMovieVector3[],
  axis: IAutoMovieVector3,
): [number, number] {
  let lo: number = Infinity;
  let hi: number = -Infinity;
  for (const p of points) {
    const d: number = p.x * axis.x + p.z * axis.z;
    lo = Math.min(lo, d);
    hi = Math.max(hi, d);
  }
  return [lo, hi];
}

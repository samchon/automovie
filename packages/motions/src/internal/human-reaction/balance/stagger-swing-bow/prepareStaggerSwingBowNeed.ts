import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare the least bow on each side that clears the standing outline.
 *
 * It reads the bow's need at a second; `chooseStaggerSwingBow` chooses its
 * side. At a swing share, the positive side carries the swinging outline's
 * lowest extent along `normal` past the standing one's highest, and the
 * negative side the reverse, each through the bow's profile
 * `16 u^2 (1 - u)^2`. Outlines whose extents along the swing do not overlap
 * need no bow. At a share with no bow, an outline not yet clear needs an
 * infinite one.
 *
 * @param fixed The standing sole's outline.
 * @param normal The horizontal unit the bow displaces along.
 * @returns The reader of the positive and the negative side's bow, metres,
 *   by the swinging sole's outline at no bow and the swing's share.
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

/**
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

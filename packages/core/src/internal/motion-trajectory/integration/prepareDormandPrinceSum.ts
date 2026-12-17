import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IDormandPrinceSum } from "./IDormandPrinceSum";

/**
 * A weighted sum of rotation-vector rates times a step: `h Σ wⱼ uⱼ`.
 * Parameter weights: The weights, as many as the rates or fewer.
 * Parameter total: The exact mathematical weight sum from the tableau, C_i or
 * zero.
 * Returns: A reader of the sum, undefined without orientation.
 */
export function prepareDormandPrinceSum(
  weights: readonly number[],
  total: number,
): IDormandPrinceSum {
  return (
    us: readonly (IAutoMovieVector3 | undefined)[],
    h: number,
  ): IAutoMovieVector3 | undefined => {
    if (us[0] === undefined) return undefined;
    const origin: IAutoMovieVector3 = us[0];
    let x: number = total * origin.x;
    let y: number = total * origin.y;
    let z: number = total * origin.z;
    weights.forEach((w: number, j: number): void => {
      if (w === 0) return;
      x += w * (us[j]!.x - origin.x);
      y += w * (us[j]!.y - origin.y);
      z += w * (us[j]!.z - origin.z);
    });
    return { x: h * x, y: h * y, z: h * z };
  };
}

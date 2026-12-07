import type {
  IAutoMovieHumanSeam,
  IAutoMovieHumanSeamConstruction,
} from "@automovie/interface";

/**
 * Cross derivatives of a ribbon leaving an owner's surface across a seam
 * (J4): `q_w = alpha D1 + beta c'` and
 * `q_ww = alpha^2 D2 + 2 alpha beta d_t D1 + beta^2 c''`.
 *
 * @param owner The owner's jet at the seam point: `along` is `c'`,
 *   `alongSecond` `c''`, `across` `D1`, `acrossSecond` `D2`, `twist` `d_t D1`.
 * @param alpha Share of the owner's cross derivative, positive so the
 *   ribbon leaves the owner instead of folding back into it.
 * @param beta Share of the seam's own tangent, the ribbon's lean along it.
 * @returns `[q_w, q_ww]`.
 */
export function humanSeamRibbon(
  owner: IAutoMovieHumanSeam.ISurfaceJet,
  alpha: number,
  beta: number,
): IAutoMovieHumanSeamConstruction.RibbonResult {
  if (alpha <= 0)
    throw new Error(`A ribbon needs a positive cross share, not ${alpha}`);
  return [
    owner.across.map(
      (v: number, k: number): number => alpha * v + beta * owner.along[k]!,
    ),
    owner.acrossSecond.map(
      (v: number, k: number): number =>
        alpha * alpha * v +
        2 * alpha * beta * owner.twist[k]! +
        beta * beta * owner.alongSecond[k]!,
    ),
  ];
}

import type { IAutoMovieHumanSeam, IAutoMovieHumanSeamConstruction } from "@automovie/interface";

export function ribbon(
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

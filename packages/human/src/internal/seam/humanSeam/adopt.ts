import type { IAutoMovieArcLengthJet, IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { scale } from "./scale";

export function adopt(
  jet: IAutoMovieArcLengthJet,
  lambda: number,
  mu: number = 0,
): IAutoMovieHumanSeamConstruction.AdoptResult {
  // A negative speed would run the neighbour back into the owner.
  if (lambda < 0)
    throw new Error(
      `A copied jet needs a speed of at least 0, not ${lambda}`,
    );
  const first: number[] = scale(jet.tangent, lambda);
  const bend: number[] = scale(jet.curvature, lambda * lambda);
  return [
    [...jet.point],
    first,
    mu === 0
      ? bend
      : bend.map((v: number, k: number): number => v + mu * jet.tangent[k]!),
  ];
}

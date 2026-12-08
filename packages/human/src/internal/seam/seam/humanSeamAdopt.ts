import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanSeamConstruction,
} from "@automovie/interface";

import { humanSeamScale } from "./humanSeamScale";

/**
 * A neighbour's parametric jet copied from an owner's arclength jet (J1):
 * `q_v = lambda T` and `q_vv = lambda^2 kappa N + mu T`.
 *
 * `lambda` is the neighbour's speed in mm per unit of its own parameter at
 * the seam, `mu` its tangential acceleration; neither changes the geometry
 * the neighbour meets, only how its parameter runs through it.
 *
 * @param jet The owner's published jet.
 * @param lambda Parameter speed; positive for a regular copy, 0 only where
 *   the neighbour itself degenerates to a point (a zero-length strip edge).
 * @param mu Tangential acceleration; 0 leaves `q_vv` across the tangent.
 * @returns `[q, q_v, q_vv]`.
 */
export function humanSeamAdopt(
  jet: IAutoMovieArcLengthJet,
  lambda: number,
  mu: number = 0,
): IAutoMovieHumanSeamConstruction.AdoptResult {
  // A negative speed would run the neighbour back into the owner.
  if (lambda < 0)
    throw new Error(
      `A copied jet needs a speed of at least 0, not ${lambda}`,
    );
  const first: number[] = humanSeamScale(jet.tangent, lambda);
  const bend: number[] = humanSeamScale(jet.curvature, lambda * lambda);
  return [
    [...jet.point],
    first,
    mu === 0
      ? bend
      : bend.map((v: number, k: number): number => v + mu * jet.tangent[k]!),
  ];
}

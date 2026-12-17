import type { AutoMovieHumanMoundLaw } from "../../../generation/anatomy/AutoMovieHumanMoundLaw";
import { HUMAN_MOUND_LAW_HALVINGS } from "./HUMAN_MOUND_LAW_HALVINGS";
import { humanMoundLawSum } from "./humanMoundLawSum";
import { humanMoundLawVolume } from "./humanMoundLawVolume";

/**
 * The projection at which a base holds a volume, mm.
 *
 * @param target The volume, mm^3.
 * @param radii The base's radii, mm.
 */
export function humanMoundLawProjection(
  target: number,
  radii: AutoMovieHumanMoundLaw.IRadii,
): number {
  if (target <= 0) throw new Error("mound law: the volume must be positive");
  const total: number = humanMoundLawSum(radii);
  const most: number = humanMoundLawVolume({
    radii,
    projection: (2 * total) / 3,
  });
  if (target > most)
    throw new Error("mound law: a volume of " + target + " mm^3 is more than this base holds, " + most + " mm^3");
  let [low, high]: [number, number] = [0, (2 * total) / 3];
  for (let k: number = 0; k < HUMAN_MOUND_LAW_HALVINGS; ++k) {
    const middle: number = (low + high) / 2;
    if ((Math.PI / 3) * middle ** 2 * (total - middle) < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

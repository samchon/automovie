import type { IAutoMovieHumanLegPrior } from "@automovie/interface";
import { AutoMovieHumanLegPrior } from "../../../generation/AutoMovieHumanLegPrior";

export function skeletalAnkleForward(
  fat: number,
  muscularity: number,
  scale: number,
): number {
  const prior: IAutoMovieHumanLegPrior.IAnkle =
    AutoMovieHumanLegPrior.PRIOR.ankle;
  return (
    (prior.offset + prior.fat * fat + prior.muscularity * muscularity) * scale
  );
}

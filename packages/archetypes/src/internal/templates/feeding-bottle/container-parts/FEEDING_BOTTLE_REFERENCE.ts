import type { AutoMovieArchetypeFeedingBottle } from "../../../../templates/props/AutoMovieArchetypeFeedingBottle";

export const FEEDING_BOTTLE_REFERENCE: Readonly<
  Record<Exclude<AutoMovieArchetypeFeedingBottle.Dimension, "milkMass">, number>
> = {
  height: 0.18,
  diameter: 0.06,
  teatLength: 0.03,
  teatDiameter: 0.016,
  mass: 0.22,
  teatMass: 0.012,
};

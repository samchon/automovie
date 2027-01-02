import type { AutoMovieArchetypeCoin } from "../../../../templates/props/AutoMovieArchetypeCoin";

export const COIN_STANDARDS = {
  quarterDollar: { diameter: 0.02426, thickness: 0.00175, mass: 0.00567 },
  oneEuro: { diameter: 0.02325, thickness: 0.00233, mass: 0.0075 },
  twoEuro: { diameter: 0.02575, thickness: 0.0022, mass: 0.0085 },
} as const satisfies Readonly<
  Record<string, Readonly<Record<AutoMovieArchetypeCoin.Dimension, number>>>
>;

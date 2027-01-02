import type { AutoMovieArchetypeCookingPot } from "../../../templates/props/AutoMovieArchetypeCookingPot";

export const COOKING_POT_SIZES: Readonly<Record<AutoMovieArchetypeCookingPot.Kind, Readonly<Record<AutoMovieArchetypeCookingPot.Dimension, number>>>> = {
  saucepan: { diameter: 0.17, height: 0.1, mass: 1.1 },
  stockpot: { diameter: 0.2286, height: 0.1524, mass: 2.4 },
};

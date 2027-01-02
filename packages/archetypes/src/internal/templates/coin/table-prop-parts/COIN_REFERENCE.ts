import type { AutoMovieArchetypeCoin } from "../../../../templates/props/AutoMovieArchetypeCoin";

export const COIN_REFERENCE = {
  diameter: 0.024,
  thickness: 0.002,
  mass: 0.0057,
} as const satisfies Readonly<Record<AutoMovieArchetypeCoin.Dimension, number>>;

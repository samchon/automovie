import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";

/**
 * What the Law fixes for senior cricket, metres: the stumps' tops 71.12 cm up,
 * the wicket 22.86 cm wide, and each bail's barrel of 5.40 cm between spigots of
 * 3.50 and 2.06 cm (`CRICKET_WICKET_SOURCE`).
 */
export const CRICKET_WICKET_SIZES = {
  height: 0.7112,
  width: 0.2286,
  barrelLength: 0.054,
  longSpigot: 0.035,
  shortSpigot: 0.0206,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeCricketWicket.Dimension, number>>
>;

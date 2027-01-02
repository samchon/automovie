import type { AutoMovieArchetypeFishingRod } from "../../../templates/props/tool/AutoMovieArchetypeFishingRod";

export const FISHING_ROD_MODELS: Readonly<Record<AutoMovieArchetypeFishingRod.Model, Readonly<Record<"length" | "mass", number>>>> = {
  NJX602MLFS: { length: 1.83, mass: 0.106 }, NJX702MLFS: { length: 2.13, mass: 0.131 },
  NJX702MHFS: { length: 2.13, mass: 0.133 }, NJX802MLFS: { length: 2.44, mass: 0.141 },
  NJX802MHFS: { length: 2.44, mass: 0.157 }, NJX802HFS: { length: 2.44, mass: 0.165 },
  NJX902MLFS: { length: 2.74, mass: 0.178 },
};

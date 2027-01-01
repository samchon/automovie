import type { AutoMovieArchetypePetBowl } from "../../../templates/props/AutoMovieArchetypePetBowl";

export const PET_BOWL_COLORS: { readonly [Name in AutoMovieArchetypePetBowl.Kind]: Readonly<Record<AutoMovieArchetypePetBowl.Colored<Name>, string>> } = {
  bowl: { shell: "#5d7f8c", foot: "#2c2f33" },
  foodScoop: { cup: "#d9dde0", handle: "#3a2a1e" },
  foodBag: { bag: "#c9583a", food: "#7a5230" },
};

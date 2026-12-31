import type { AutoMovieArchetypeHairTie } from "../../../../../templates/props/AutoMovieArchetypeHairTie";

/** What each kind is called and its color where its author says nothing. */
export const HAIR_TIE_LOOKS: Readonly<
  Record<
    AutoMovieArchetypeHairTie.Kind,
    Readonly<{ name: string; color: string }>
  >
> = {
  elasticBand: { name: "elastic hair band", color: "#1d1f22" },
  scrunchie: { name: "scrunchie", color: "#8b5a83" },
};

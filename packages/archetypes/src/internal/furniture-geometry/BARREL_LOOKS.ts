import type { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";

/** What each kind of barrel is called, and its colour where the author states none: authored. */
export const BARREL_LOOKS: Readonly<
  Record<AutoMovieArchetypeBarrel.Kind, Readonly<{ name: string; color: string }>>
> = {
  steelDrum: { name: "steel drum", color: "#4a6b8a" },
  keg: { name: "keg", color: "#b9bec4" },
};

import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";

/** What each kind is built of where its author says nothing. */
export const NECKLACE_FORMS: Readonly<
  Record<
    AutoMovieArchetypeNecklace.Kind,
    Readonly<AutoMovieArchetypeNecklace.IForm>
  >
> = {
  chain: {
    name: "necklace",
    clasp: true,
    material: "steel",
    color: "#d4af37",
  },
  ribbon: {
    name: "neck medal",
    clasp: false,
    material: "composite",
    color: "#1f4fa3",
  },
};

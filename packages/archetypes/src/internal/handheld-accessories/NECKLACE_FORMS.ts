import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";
import { NECKLACE_CLASP } from "./NECKLACE_CLASP";

/** What each kind is built of where its author says nothing. */
export const NECKLACE_FORMS: Readonly<
  Record<
    AutoMovieArchetypeNecklace.Kind,
    Readonly<AutoMovieArchetypeNecklace.IForm>
  >
> = {
  chain: {
    name: "necklace",
    clasp: NECKLACE_CLASP,
    material: "steel",
    color: "#d4af37",
    pendant: "#c9a227",
  },
  ribbon: {
    name: "neck medal",
    clasp: null,
    material: "composite",
    color: "#1f4fa3",
    pendant: "#c9a227",
  },
};

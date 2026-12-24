import type { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";

/** What each kind is built of where its author says nothing. */
export const CLEANING_FORMS: Readonly<
  Record<
    AutoMovieArchetypeCleaning.Kind,
    Readonly<AutoMovieArchetypeCleaning.IForm>
  >
> = {
  cloth: { grip: "precision", material: "fabric", color: "#4f86c6" },
  sponge: { grip: "power", material: "foam", color: "#f2d24b" },
};

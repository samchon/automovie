import type { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";

/** What each kind is built of where its author says nothing. */
export const PALETTE_FORMS: Readonly<
  Record<
    AutoMovieArchetypePalette.Kind,
    Readonly<AutoMovieArchetypePalette.IForm>
  >
> = {
  palette: { hole: true, material: "wood", color: "#b8925a" },
  cloth: { hole: false, material: "felt", color: "#d9d2c3" },
  ribbon: { hole: false, material: "felt", color: "#d9d2c3" },
};

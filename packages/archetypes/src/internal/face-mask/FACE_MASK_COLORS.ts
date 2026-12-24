import type { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";

/** The color of each mask's shell where the author states none. Authored. */
export const FACE_MASK_COLORS: Readonly<
  Record<AutoMovieArchetypeFaceMask.Kind, string>
> = {
  pleatedSurgical: "#8fc4d8",
  cloth: "#4b5563",
  respirator: "#eef0ee",
};

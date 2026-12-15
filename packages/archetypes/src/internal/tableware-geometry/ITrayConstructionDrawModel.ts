import type { AutoMovieArchetypeTray } from "../../props/household/AutoMovieArchetypeTray";

/** The selected tray entry and its authored dimensions. */
export interface ITrayConstructionDrawModel {
  name: AutoMovieArchetypeTray.Model | undefined;
  figures: AutoMovieArchetypeTray.Figures;
}

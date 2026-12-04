import type { AutoMovieArchetypeVessel } from "../../../props/AutoMovieArchetypeVessel";

/** The selected vessel entry and its authored dimensions. */
export interface IDrawModel {
  name: AutoMovieArchetypeVessel.Model | undefined;
  figures: AutoMovieArchetypeVessel.Figures;
}

import type { AutoMovieArchetypeVessel } from "../../props/container/AutoMovieArchetypeVessel";

/** The selected vessel entry and its authored dimensions. */
export interface IVesselConstructionDrawModel {
  name: AutoMovieArchetypeVessel.Model | undefined;
  figures: AutoMovieArchetypeVessel.Figures;
}

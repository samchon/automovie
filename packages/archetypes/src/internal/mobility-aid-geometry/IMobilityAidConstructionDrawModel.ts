import type { AutoMovieArchetypeMobilityAid } from "../../props/equipment/AutoMovieArchetypeMobilityAid";

/** The selected mobility-aid entry and its authored dimensions. */
export interface IMobilityAidConstructionDrawModel {
  name: AutoMovieArchetypeMobilityAid.Model | undefined;
  figures: AutoMovieArchetypeMobilityAid.Figures;
}

import type { AutoMovieArchetypeMobilityAid } from "../../props/equipment/AutoMovieArchetypeMobilityAid";

/**
 * Model dimensions in the legacy family's recorded units.
 */
export type MobilityAidConstructionDimensions = Partial<
  Record<AutoMovieArchetypeMobilityAid.Dimension, number>
>;

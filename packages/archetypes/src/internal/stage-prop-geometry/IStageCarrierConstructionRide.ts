import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";

export interface IStageCarrierConstructionRide {
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeHolster.Dimension, number>>
  >;
}

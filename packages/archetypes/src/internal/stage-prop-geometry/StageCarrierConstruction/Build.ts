import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeHolster } from "../../../weapons/AutoMovieArchetypeHolster";

/*
 * Geometry callback for the display carrier catalogue.
 */
/**
 * Draws one carrier in its own local wear frame.
 */
export type Build = (
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHolster.Affordance,
    AutoMovieArchetypeHolster.Dimension
  >,
  dimensions: Readonly<
    Partial<Record<AutoMovieArchetypeHolster.Dimension, number>>
  >,
  slots: number,
) => void;

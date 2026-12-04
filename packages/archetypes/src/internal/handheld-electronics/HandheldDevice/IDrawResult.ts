import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";

import type { Dimension } from "./Dimension";

/**
 * A given device's admitted complete dimensions and a builder attached to its
 * draw session.
 */
export interface IDrawResult<Id extends string> {
  /**
   * The composite builder that records the selected device's dimension
   * provenance.
   */
  builder: AutoMovieArchetypeBuilder<Id, Dimension>;

  /** Complete admitted case dimensions in metres and mass in kilograms. */
  size: Record<Dimension, number>;
}

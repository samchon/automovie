import type { AutoMovieArchetypeStreetFixture } from "../../architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

/*
 * The saved measurements of ground-standing street objects and the round post
 * contact shared by a bollard and lamp post.
 */
/**
 * The street model's seeded dimensions and its empty builder.
 */
export interface IStreetFixtureDrawFixture<Id extends string> {
  /**
   * A fresh builder with the drawn identity and physical material.
   */
  builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeStreetFixture.Dimension
  >;
  /**
   * Recorded dimension values in metres or kilograms.
   */
  d: Partial<Record<AutoMovieArchetypeStreetFixture.Dimension, number>>;
}

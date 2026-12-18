import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";

/** The discrete choices a street fixture is made by. */
export interface IStreetFixtureChoices {
  /** Which fixture. */
  kind: AutoMovieArchetypeStreetFixture.Kind;

  /** A cone's, a bollard's or a sign's read model. */
  model?: AutoMovieArchetypeStreetFixture.Model;
}

import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";

/** The discrete choice a fire ring is made by. */
export interface IFireRingChoices {
  /** Which ring. */
  kind: AutoMovieArchetypeFireRing.Kind;
}

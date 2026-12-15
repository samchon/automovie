import type { AutoMovieArchetypeValve } from "../../architecture/structure/AutoMovieArchetypeValve";

/** A drawn gate valve model and the dimensions it fixes. */
export interface IValveModel {
  name: AutoMovieArchetypeValve.Model | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeValve.Dimension, number>>>;
}

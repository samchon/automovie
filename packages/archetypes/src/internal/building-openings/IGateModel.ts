import type { AutoMovieArchetypeGate } from "../../architecture/AutoMovieArchetypeGate";

/** A drawn gate passage model and the dimensions it fixes. */
export interface IGateModel {
  name: AutoMovieArchetypeGate.Passage | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeGate.Dimension, number>>
  >;
}

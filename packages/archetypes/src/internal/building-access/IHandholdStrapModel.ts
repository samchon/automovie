import type { AutoMovieArchetypeHandhold } from "../../architecture/structure/AutoMovieArchetypeHandhold";

/**
 * The strap model a handhold selected, with the figures it fixes.
 */
export interface IHandholdStrapModel {
  name: AutoMovieArchetypeHandhold.Strap | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeHandhold.Dimension, number>>
  >;
}

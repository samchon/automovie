import type { AutoMovieArchetypeControl } from "../../architecture/interior/AutoMovieArchetypeControl";

/** A drawn control lever model and the dimensions it fixes. */
export interface IControlModel {
  name: AutoMovieArchetypeControl.Lever | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeControl.Dimension, number>>
  >;
}

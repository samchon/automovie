import type { AutoMovieArchetypePolearm } from "../../weapons/AutoMovieArchetypePolearm";

export interface IPolearmModel {
  figures: Readonly<
    Partial<Record<AutoMovieArchetypePolearm.Dimension, number>>
  >;
}

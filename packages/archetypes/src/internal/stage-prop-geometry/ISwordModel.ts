import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";

export interface ISwordModel {
  figures: Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>;
}

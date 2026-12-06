import type { AutoMovieArchetypeLandingMat } from "../../sport/AutoMovieArchetypeLandingMat";

export interface ILandingMatLayout {
  name: AutoMovieArchetypeLandingMat.Layout | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>
  >;
}

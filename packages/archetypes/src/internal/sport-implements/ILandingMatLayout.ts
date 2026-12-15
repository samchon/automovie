import type { AutoMovieArchetypeLandingMat } from "../../sport/equipment/AutoMovieArchetypeLandingMat";

export interface ILandingMatLayout {
  name: AutoMovieArchetypeLandingMat.Layout | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>
  >;
}

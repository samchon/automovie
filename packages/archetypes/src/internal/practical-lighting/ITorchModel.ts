import type { AutoMovieArchetypeTorch } from "../../props/equipment/AutoMovieArchetypeTorch";

/** A drawn torch model and the figures it fixes. */
export interface ITorchModel {
  name: AutoMovieArchetypeTorch.Model | undefined;
  figures: AutoMovieArchetypeTorch.Figures;
}

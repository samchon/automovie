import type { AutoMovieArchetypeTableware } from "../../../templates/props/household/AutoMovieArchetypeTableware";

export const TABLEWARE_MODELS: Readonly<{
  [K in AutoMovieArchetypeTableware.Kind]?: Readonly<Record<Exclude<AutoMovieArchetypeTableware.IKindModels[K], "specimen">, AutoMovieArchetypeTableware.Figures>>;
}> = {
  plate: {
    sidePlate: { diameter: 0.2, height: 0.02, mass: 0.41 },
    dinnerPlate: { diameter: 0.27, height: 0.03, mass: 0.77 },
    joyn27: { diameter: 0.27, height: 0.025, mass: 0.71 },
    sunnyDay27: { diameter: 0.27, height: 0.028, mass: 0.59 },
  },
  platter: {
    serving27: { length: 0.27, width: 0.15, height: 0.03, mass: 0.52 },
    loft34: { length: 0.338, width: 0.24, height: 0.031, mass: 0.965 },
    midas33: { length: 0.332, width: 0.212, height: 0.038, mass: 0.78 },
  },
};

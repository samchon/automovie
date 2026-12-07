import type {
  AutoMovieHumanSexPair,
  IAutoMovieAffineCoefficients,
} from "@automovie/interface";

/** Head length g-op on stature, mm; ANSUR II, women then men. */
export const HUMAN_HEAD_ANATOMY_HEAD_LENGTH_ON_STATURE: AutoMovieHumanSexPair<IAutoMovieAffineCoefficients> =
  [
    { a: 122.19, b: 0.0415 },
    { a: 133.08, b: 0.0378 },
  ];

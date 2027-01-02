import type { AutoMovieArchetypeDressGlove } from "../../../../templates/props/AutoMovieArchetypeDressGlove";

export const DRESS_GLOVE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeDressGlove.Kind, Readonly<Record<AutoMovieArchetypeDressGlove.Dimension, number>>>
> = {
  leather: {
    handLength: 0.19,
    palmWidth: 0.09,
    palmDepth: 0.05,
    cuffLength: 0.05,
    thickness: 0.0015,
    mass: 0.06,
  },
  knit: {
    handLength: 0.19,
    palmWidth: 0.09,
    palmDepth: 0.05,
    cuffLength: 0.07,
    thickness: 0.002,
    mass: 0.035,
  },
  medical: {
    handLength: 0.19,
    palmWidth: 0.09,
    palmDepth: 0.05,
    cuffLength: 0.08,
    thickness: 0.0002,
    mass: 0.005,
  },
};

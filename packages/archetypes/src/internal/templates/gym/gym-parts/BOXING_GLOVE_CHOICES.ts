import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeBoxingGlove } from "../../../../templates/gym/AutoMovieArchetypeBoxingGlove";
import { BOXING_GLOVE_WEIGHTS } from "../training-apparatus/BOXING_GLOVE_WEIGHTS";

export const BOXING_GLOVE_CHOICES = {
  weight: kindsOf<AutoMovieArchetypeBoxingGlove.Weight>(BOXING_GLOVE_WEIGHTS),
} as const;

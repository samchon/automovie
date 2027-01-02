import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeStylus } from "../../../../templates/props/AutoMovieArchetypeStylus";
import { STYLUS_MODELS } from "../digital-stylus/STYLUS_MODELS";

export const STYLUS_CHOICES = {
  model: kindsOf<AutoMovieArchetypeStylus.Model>(STYLUS_MODELS),
} as const;

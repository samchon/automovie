import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeGroomingBrush } from "../../../../templates/animals/AutoMovieArchetypeGroomingBrush";
import { GROOMING_BRUSH_MODELS } from "../animal-care-props/GROOMING_BRUSH_MODELS";

export const GROOMING_BRUSH_CHOICES = {
  model: kindsOf<Exclude<AutoMovieArchetypeGroomingBrush.Model, "specimen">>(GROOMING_BRUSH_MODELS),
} as const;

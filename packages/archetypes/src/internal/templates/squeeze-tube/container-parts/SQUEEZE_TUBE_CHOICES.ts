import { kindsOf } from "../authored-measures/kindsOf";
import { GROOMING_PROP_DRAW_MODELS } from "../handheld-accessories/GROOMING_PROP_DRAW_MODELS";

export const SQUEEZE_TUBE_CHOICES = {
  model: kindsOf(GROOMING_PROP_DRAW_MODELS.tube),
} as const;

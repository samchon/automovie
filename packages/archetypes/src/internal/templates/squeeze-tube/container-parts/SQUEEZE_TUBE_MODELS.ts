import { GROOMING_PROP_DRAW_MODELS } from "../handheld-accessories/GROOMING_PROP_DRAW_MODELS";
import type { GroomingPropDrawFigures } from "../handheld-accessories/GroomingPropDrawFigures";

export const SQUEEZE_TUBE_MODELS: Readonly<
  Record<keyof typeof GROOMING_PROP_DRAW_MODELS.tube, GroomingPropDrawFigures>
> = GROOMING_PROP_DRAW_MODELS.tube;

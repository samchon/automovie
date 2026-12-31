import type { GROOMING_PROP_DRAW_MODELS } from "./GROOMING_PROP_DRAW_MODELS";

/**
 * The read model names each kind selects from in `MODELS`, `never` for a kind
 * without read models.
 */
export interface IGroomingPropDrawKindModels {
  tissue: never;
  comb: never;
  toothbrush: never;
  tube: keyof typeof GROOMING_PROP_DRAW_MODELS.tube;
  razor: keyof typeof GROOMING_PROP_DRAW_MODELS.razor;
  lipstick: never;
}

import type { HAND_TOOL_DRAW_MODELS } from "./HAND_TOOL_DRAW_MODELS";

/**
 * The read model names each kind selects from in `HAND_TOOL_DRAW_MODELS`, `never` for a kind
 * without read models.
 */
export interface IHandToolDrawKindModels {
  hammer: never;
  saw: never;
  screwdriver: never;
  spoon: never;
  fork: never;
  ladle: never;
  knife: keyof typeof HAND_TOOL_DRAW_MODELS.knife;
  primingWire: never;
}

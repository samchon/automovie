import type { LONG_IMPLEMENT_DRAW_MODELS } from "./LONG_IMPLEMENT_DRAW_MODELS";

/*
 * The fishing rods read: Daiwa's seven Ninja X two-piece spinning rods, by
 * length and casting weight.
 */
/**
 * The read model names each kind selects from in `LONG_IMPLEMENT_DRAW_MODELS`, `never` for a kind
 * without read models.
 */
export interface ILongImplementDrawKindModels {
  broom: never;
  mop: never;
  shovel: never;
  forestAxe: never;
  fishingRod: keyof typeof LONG_IMPLEMENT_DRAW_MODELS.fishingRod;
  spongeRammer: never;
  worm: never;
  trailHandspike: never;
  sling: never;
  atlatl: never;
}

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
  fishingRod:
    | "NJX602MLFS"
    | "NJX702MLFS"
    | "NJX702MHFS"
    | "NJX802MLFS"
    | "NJX802MHFS"
    | "NJX802HFS"
    | "NJX902MLFS";
  spongeRammer: never;
  worm: never;
  trailHandspike: never;
  sling: never;
  atlatl: never;
}

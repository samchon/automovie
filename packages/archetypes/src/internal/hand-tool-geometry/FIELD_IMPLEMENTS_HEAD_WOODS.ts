import { FIELD_IMPLEMENTS_ASH } from "./FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_ELM } from "./FIELD_IMPLEMENTS_ELM";
import type { IFieldImplementHeadWoods } from "./IFieldImplementHeadWoods";

/**
 * Which wood each head is drawn in: the first of the manual's listed woods
 * (p. 128: rammer heads "of ash, maple, birch, beech, elm, gum, or other
 * tough woods"; sponge heads "of elm or poplar"), a choice.
 */
export const FIELD_IMPLEMENTS_HEAD_WOODS: Readonly<IFieldImplementHeadWoods> = {
  rammer: FIELD_IMPLEMENTS_ASH,
  sponge: FIELD_IMPLEMENTS_ELM,
};

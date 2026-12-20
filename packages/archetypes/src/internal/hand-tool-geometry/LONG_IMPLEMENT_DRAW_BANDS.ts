import { THROWERS_BANDS } from "../handheld-accessories/THROWERS_BANDS";
import { FIELD_IMPLEMENTS_BANDS } from "./FIELD_IMPLEMENTS_BANDS";
import { FOREST_AXE_BANDS } from "./FOREST_AXE_BANDS";
import type { LongImplementDrawBands } from "./LongImplementDrawBands";

/**
 * The band of each free dimension, by kind; an axe and a handspike have no
 * drawn shaft diameter, a broom, a mop, a shovel, a fishing rod and a field
 * gun's implements no head of their own sizes.
 */
export const LONG_IMPLEMENT_DRAW_BANDS: LongImplementDrawBands = {
  sling: THROWERS_BANDS.sling,
  atlatl: THROWERS_BANDS.atlatl,
  spongeRammer: FIELD_IMPLEMENTS_BANDS.spongeRammer,
  worm: FIELD_IMPLEMENTS_BANDS.worm,
  trailHandspike: FIELD_IMPLEMENTS_BANDS.trailHandspike,
  forestAxe: FOREST_AXE_BANDS,
  fishingRod: {},
  broom: {},
  mop: {},
  shovel: {},
};

import { THROWERS_BANDS } from "../handheld-accessories/THROWERS_BANDS";
import { FIELD_IMPLEMENTS_BANDS } from "./FIELD_IMPLEMENTS_BANDS";
import { FOREST_AXE_BANDS } from "./FOREST_AXE_BANDS";
import type { LongImplementDrawBands } from "./LongImplementDrawBands";

/**
 * The published band of each dimension, by kind. A broom, a mop, a shovel and a
 * fishing rod have none, and the sizes without one are the author's or an
 * estimated reference's.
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

import { kindsOf } from "../authored-measures/kindsOf";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/**
 * Every kind, for a caller that reads one at run time.
 */
export const LONG_IMPLEMENT_DRAW_KINDS: readonly LongImplementDrawKind[] = kindsOf<LongImplementDrawKind>(
  {
    broom: true,
    mop: true,
    shovel: true,
    forestAxe: true,
    fishingRod: true,
    spongeRammer: true,
    worm: true,
    trailHandspike: true,
    sling: true,
    atlatl: true,
  },
);

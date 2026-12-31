import type { PartMeasure } from "./PartMeasure";

/**
 * A solid's part in the published mass of a whole that is hollow or of many materials inside.
 *
 * @param share Its estimated weight against that of the others, in any one unit.
 */
export function heft<Share extends PartMeasure>(share: Share): {
  readonly weight: { readonly type: "allocated"; readonly share: Share };
} {
  return { weight: { type: "allocated", share } };
}

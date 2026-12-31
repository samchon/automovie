import type { IAutoMovieGarmentLimit } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { garmentLimits } from "../garment-pattern/garmentLimits";

/** What the shares of a body block must keep, each named by its public field. */
export function shirtBlockLimits(
  block: AutoMovieArchetypeShirt.IBlock,
  sleeveless: boolean,
): readonly IAutoMovieGarmentLimit[] {
  const { cap } = block;
  return [
    ...garmentLimits("block", block, ["pitch"], { above: 0, reason: "an armhole lies outside the centre" }),
    ...(sleeveless ? [] : [
      ...garmentLimits("block.cap", cap, ["height"], { above: 0, reason: "a cap rises over the underarm" }),
      ...garmentLimits("block.cap", cap, ["width"], {
        minimum: 0,
        maximum: 1,
        reason: "the fitting leaves a share of the width alone",
      }),
    ]),
  ];
}

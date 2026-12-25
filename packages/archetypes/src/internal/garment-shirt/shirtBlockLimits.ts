import type { IAutoMovieGarmentLimit } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { garmentLimits } from "../garment-pattern/garmentLimits";

/** What the shares of a body block must keep, each named by its public field. */
export function shirtBlockLimits(block: Shirt.IBlock): readonly IAutoMovieGarmentLimit[] {
  const { neck, cap } = block;
  const finite = { reason: "a share is a finite number" };
  return [
    ...garmentLimits("block", block, ["pitch"], { above: 0, reason: "an armhole lies outside the centre" }),
    ...garmentLimits("block", block, ["deeper"], finite),
    ...garmentLimits("block.neck", neck, ["centre", "shoulder"], finite),
    ...garmentLimits("block.cap", cap, ["height"], { above: 0, reason: "a cap rises over the underarm" }),
    ...garmentLimits("block.cap", cap, ["width"], {
      minimum: 0,
      maximum: 1,
      reason: "the fitting leaves a share of the width alone",
    }),
    ...(["front", "back"] as const).flatMap((face) =>
      garmentLimits(`block.cap.pitch.${face}`, cap.pitch[face], ["x", "y"], finite),
    ),
    ...cap.quadrants.flatMap((quadrant, i) =>
      garmentLimits(`block.cap.quadrants[${i}]`, quadrant, ["offset", "before", "after"], finite),
    ),
  ];
}

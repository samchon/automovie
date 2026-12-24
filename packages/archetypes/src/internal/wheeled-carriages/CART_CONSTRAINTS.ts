import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** The rows that couple a kind's dimensions, so that its parts keep a length. */
export const CART_CONSTRAINTS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeCart.Kind,
      readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[]
    >
  >
> = {
  trolley: [
    {
      terms: { castorRise: 1, castorLeg: -1 },
      minimum: 0,
      reason: "A castor's crown stands over its wheel, half a fork leg clear of it.",
    },
    {
      terms: {
        handleHeight: 1, gripDiameter: -0.5, rimDrop: -1, basketDepth: -1,
        wheelDiameter: -1, castorRise: -1, frameTube: -1,
      },
      minimum: 0,
      reason: "The basket hangs between the push bar and the chassis.",
    },
    {
      terms: { length: 1, rearGap: -1, castorSetback: -2 },
      minimum: 0,
      reason: "The front castors stand ahead of the rear ones.",
    },
  ],
  wheelbarrow: [
    {
      terms: { trayLength: 1, trayFloorLength: -1, trayNose: -1 },
      minimum: 0,
      reason: "The tray opens upward at its back as at its front.",
    },
    {
      terms: { width: 1, trayFloorWidth: -1 },
      minimum: 0,
      reason: "The tray opens upward at its sides.",
    },
    {
      terms: { trayHeight: 1, frameTube: -1 },
      minimum: 0,
      reason: "The tray lies on the frame, above the ground.",
    },
    {
      terms: { handleHeight: 1, trayHeight: -1 },
      minimum: 0,
      reason: "The handles rise from the frame under the tray.",
    },
  ],
};

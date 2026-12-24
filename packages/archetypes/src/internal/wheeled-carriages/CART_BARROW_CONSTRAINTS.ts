import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** The rows that couple the tray, the frame and the handles of a wheelbarrow. */
export const CART_BARROW_CONSTRAINTS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] = [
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
];

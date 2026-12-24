import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** A front axle's wheels, and the pole between the hounds ahead of it. */
export const CART_FRONT_CONSTRAINTS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] =
  [
    {
      terms: { axleDiameter: 1, houndDiameter: -1 },
      minimum: 0,
      reason: "The hounds turn under what stands on the front axle.",
    },
    {
      terms: { poleHitch: 1, poleDiameter: -1 },
      minimum: 0,
      reason:
        "The pole's own end stays ahead of what stands on the front axle as the pole rises.",
    },
    {
      terms: {
        frontWheelDiameter: 0.5,
        tyreDepth: -1,
        rimDepth: -1,
        hubDiameter: -0.5,
      },
      minimum: 0.01,
      reason: "A front wheel's spokes reach from its hub to its rim.",
    },
  ];

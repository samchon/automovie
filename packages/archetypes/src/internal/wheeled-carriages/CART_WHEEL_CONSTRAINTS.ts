import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

type Row = IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>;

/** The hub, the spokes and the rim of a drawn kind's hind or only wheels. */
export const CART_WHEEL_CONSTRAINTS: readonly Row[] = [
  {
    terms: {
      wheelDiameter: 0.5,
      tyreDepth: -1,
      rimDepth: -1,
      hubDiameter: -0.5,
    },
    minimum: 0.01,
    reason: "A wheel's spokes reach from its hub to its rim.",
  },
  {
    terms: { hubDiameter: 1, axleDiameter: -1 },
    minimum: 0.01,
    reason: "A wheel's hub goes round its axle.",
  },
  {
    terms: { hubLength: 1, wheelWidth: -1 },
    minimum: 0,
    reason: "A wheel's hub is at least as long as its rim is wide.",
  },
];

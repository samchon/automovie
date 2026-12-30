import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { RETAIL_CHECKOUT_FIT } from "./RETAIL_CHECKOUT_FIT";
import { RETAIL_CHECKOUT_UNITS } from "./RETAIL_CHECKOUT_UNITS";

type Dimension = AutoMovieArchetypeRetailCheckout.Dimension;

/** The dimensions of the retail checkout family. */
export function drawRetailCheckout(
  params: AutoMovieArchetypeRetailCheckout.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // Every dimension the author states is fixed, so a dimension of the other
  // kind reaches the chosen kind's limits and is reported.
  const { location: _location, id: _id, colors: _colors, kind, ...fixed } = params;
  return {
    family: "retailCheckout",
    units: RETAIL_CHECKOUT_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: RETAIL_CHECKOUT_FIT[kind]?.constraints,
    choices: {
      kind: {
        value: kind,
        options: {
          barcodeScanner: { limits: RETAIL_CHECKOUT_FIT.barcodeScanner.limits },
          checkoutCounter: { limits: RETAIL_CHECKOUT_FIT.checkoutCounter.limits },
        },
      },
    },
  };
}

import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";

type Bands<Dimension extends string> = Readonly<
  Partial<Record<Dimension, IAutoMovieModelBand>>
>;

/** No retail checkout kind has a sourced sampling range. */
export const RETAIL_CHECKOUT_BANDS: Readonly<{
  barcodeScanner: Bands<AutoMovieArchetypeRetailCheckout.BarcodeScannerDimension>;
  checkoutCounter: Bands<AutoMovieArchetypeRetailCheckout.CheckoutCounterDimension>;
}> = {
  barcodeScanner: {},
  checkoutCounter: {},
};

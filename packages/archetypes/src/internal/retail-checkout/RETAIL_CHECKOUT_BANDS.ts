import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";

/** No retail checkout kind has a sourced sampling range. */
export const RETAIL_CHECKOUT_BANDS: Readonly<{
  barcodeScanner: Readonly<
    Partial<Record<AutoMovieArchetypeRetailCheckout.BarcodeScannerDimension, IAutoMovieModelBand>>
  >;
  checkoutCounter: Readonly<
    Partial<Record<AutoMovieArchetypeRetailCheckout.CheckoutCounterDimension, IAutoMovieModelBand>>
  >;
}> = {
  barcodeScanner: {},
  checkoutCounter: {},
};

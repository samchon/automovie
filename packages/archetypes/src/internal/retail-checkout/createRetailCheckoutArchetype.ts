import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { createBarcodeScannerArchetype } from "./createBarcodeScannerArchetype";
import { createCheckoutCounterArchetype } from "./createCheckoutCounterArchetype";

/** A barcode scanner or a checkout counter. */
export function createRetailCheckoutArchetype(
  params: AutoMovieArchetypeRetailCheckout.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRetailCheckout.Affordance,
  AutoMovieArchetypeRetailCheckout.Dimension
> {
  return params.kind === "barcodeScanner"
    ? createBarcodeScannerArchetype(params, seed)
    : createCheckoutCounterArchetype(params, seed);
}

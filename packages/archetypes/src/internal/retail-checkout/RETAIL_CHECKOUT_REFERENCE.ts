import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";

/** One layout of each retail checkout kind. The sizes are estimates that an author can state over. */
export const RETAIL_CHECKOUT_REFERENCE: Readonly<{
  barcodeScanner: Readonly<
    Record<AutoMovieArchetypeRetailCheckout.BarcodeScannerDimension | "mass", number>
  >;
  checkoutCounter: Readonly<
    Record<AutoMovieArchetypeRetailCheckout.CheckoutCounterDimension | "mass", number>
  >;
}> = {
  barcodeScanner: {
    headWidth: 0.066,
    headBackWidth: 0.05,
    headHeight: 0.05,
    headDepth: 0.1,
    headChamfer: 0.008,
    handleLength: 0.11,
    handleWidth: 0.034,
    handleDepth: 0.042,
    handleLean: 0.02,
    footHeight: 0.015,
    footDiameter: 0.045,
    triggerWidth: 0.018,
    triggerHeight: 0.03,
    triggerDepth: 0.012,
    triggerTravel: 0.004,
    windowWidth: 0.048,
    windowHeight: 0.032,
    windowThickness: 0.002,
    mass: 0.16,
  },
  checkoutCounter: {
    length: 2.4,
    depth: 0.9,
    height: 0.95,
    topThickness: 0.04,
    inlayProud: 0.003,
    toeKick: 0.1,
    toeRecess: 0.05,
    beltLength: 1.1,
    beltWidth: 0.55,
    beltThickness: 0.01,
    scannerLength: 0.35,
    scannerWidth: 0.45,
    packingLength: 0.7,
    ledgeDepth: 0.25,
    ledgeThickness: 0.03,
    baggingReach: 0.22,
    baggingRadius: 0.06,
    wireDiameter: 0.01,
    mass: 85,
  },
};

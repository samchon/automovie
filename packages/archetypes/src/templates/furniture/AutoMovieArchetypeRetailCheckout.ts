import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareRetailCheckoutPart } from "../../internal/templates/retail-checkout/declareRetailCheckoutPart";

/** Declares a handheld barcode scanner or a retail checkout counter. */
export namespace AutoMovieArchetypeRetailCheckout {
  /** Contact places and articulations of the retail checkout kinds. */
  export type Affordance =
    | "grip"
    | "trigger"
    | "triggerPush"
    | "scanWindow"
    | "mount"
    | "belt"
    | `slat${number}`
    | "scannerTop"
    | "baggingHook"
    | "customerEdge";

  /** Measurements of a barcode scanner, in metres. */
  export type BarcodeScannerDimension =
    | "headWidth"
    | "headBackWidth"
    | "headHeight"
    | "headDepth"
    | "headChamfer"
    | "handleLength"
    | "handleWidth"
    | "handleDepth"
    | "handleLean"
    | "footHeight"
    | "footDiameter"
    | "triggerWidth"
    | "triggerHeight"
    | "triggerDepth"
    | "triggerTravel"
    | "windowWidth"
    | "windowHeight"
    | "windowThickness";

  /** Measurements of a checkout counter, in metres. */
  export type CheckoutCounterDimension =
    | "length"
    | "depth"
    | "height"
    | "topThickness"
    | "inlayProud"
    | "toeKick"
    | "toeRecess"
    | "beltLength"
    | "beltWidth"
    | "beltThickness"
    | "scannerLength"
    | "scannerWidth"
    | "packingLength"
    | "ledgeDepth"
    | "ledgeThickness"
    | "baggingReach"
    | "baggingRadius"
    | "wireDiameter";

  /** Every measurement of both kinds, plus empty `mass` in kilograms. */
  export type Dimension = BarcodeScannerDimension | CheckoutCounterDimension | "mass";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS = {
    foot: "#1f2124",
    handle: "#2f3236",
    head: "#3a3d42",
    window: "#8fb3c7",
    trigger: "#d94a2b",
    plinth: "#4a4d52",
    body: "#9aa0a6",
    top: "#b8bcc2",
    belt: "#2f3236",
    scannerBed: "#7ea2b3",
    ledge: "#b08a60",
    hook: "#c0c4ca",
  } as const;

  /** Colored part names. */
  export type Colored = keyof typeof COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    headWidth: "m", headBackWidth: "m", headHeight: "m", headDepth: "m", headChamfer: "m",
    handleLength: "m", handleWidth: "m", handleDepth: "m", handleLean: "m",
    footHeight: "m", footDiameter: "m",
    triggerWidth: "m", triggerHeight: "m", triggerDepth: "m", triggerTravel: "m",
    windowWidth: "m", windowHeight: "m", windowThickness: "m",
    length: "m", depth: "m", height: "m", topThickness: "m", inlayProud: "m",
    toeKick: "m", toeRecess: "m", beltLength: "m", beltWidth: "m", beltThickness: "m",
    scannerLength: "m", scannerWidth: "m", packingLength: "m",
    ledgeDepth: "m", ledgeThickness: "m", baggingReach: "m", baggingRadius: "m", wireDiameter: "m",
    mass: "kg",
  };

  /** The kinds of retail checkout. */
  export type Kind = "barcodeScanner" | "checkoutCounter";

  /** Lists the kind values accepted. */
  export const KINDS: readonly Kind[] = ["barcodeScanner", "checkoutCounter"];

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<{
    barcodeScanner: Readonly<Partial<Record<BarcodeScannerDimension, IAutoMovieModelBand>>>;
    checkoutCounter: Readonly<Partial<Record<CheckoutCounterDimension, IAutoMovieModelBand>>>;
  }> = { barcodeScanner: {}, checkoutCounter: {} };

  /** Reference layouts for each kind. */
  export const REFERENCE: Readonly<{
    barcodeScanner: Readonly<Record<BarcodeScannerDimension | "mass", number>>;
    checkoutCounter: Readonly<Record<CheckoutCounterDimension | "mass", number>>;
  }> = {
    barcodeScanner: {
      headWidth: 0.066, headBackWidth: 0.05, headHeight: 0.05, headDepth: 0.1, headChamfer: 0.008,
      handleLength: 0.11, handleWidth: 0.034, handleDepth: 0.042, handleLean: 0.02,
      footHeight: 0.015, footDiameter: 0.045,
      triggerWidth: 0.018, triggerHeight: 0.03, triggerDepth: 0.012, triggerTravel: 0.004,
      windowWidth: 0.048, windowHeight: 0.032, windowThickness: 0.002,
      mass: 0.16,
    },
    checkoutCounter: {
      length: 2.4, depth: 0.9, height: 0.95, topThickness: 0.04, inlayProud: 0.003,
      toeKick: 0.1, toeRecess: 0.05, beltLength: 1.1, beltWidth: 0.55, beltThickness: 0.01,
      scannerLength: 0.35, scannerWidth: 0.45, packingLength: 0.7,
      ledgeDepth: 0.25, ledgeThickness: 0.03, baggingReach: 0.22, baggingRadius: 0.06, wireDiameter: 0.01,
      mass: 85,
    },
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a checkout part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    readonly kind?: Kind;
    readonly slats?: number;
    readonly mass?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a barcode scanner or a checkout counter as a part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRetailCheckoutPart(params);
  }
}

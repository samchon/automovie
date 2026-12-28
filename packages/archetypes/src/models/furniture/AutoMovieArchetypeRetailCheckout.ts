import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareRetailCheckoutPart } from "../../internal/part-templates/furniture/declareRetailCheckoutPart";
import { RETAIL_CHECKOUT_BANDS } from "../../internal/retail-checkout/RETAIL_CHECKOUT_BANDS";
import { RETAIL_CHECKOUT_COLORS } from "../../internal/retail-checkout/RETAIL_CHECKOUT_COLORS";
import { RETAIL_CHECKOUT_REFERENCE } from "../../internal/retail-checkout/RETAIL_CHECKOUT_REFERENCE";
import { RETAIL_CHECKOUT_UNITS } from "../../internal/retail-checkout/RETAIL_CHECKOUT_UNITS";
import { createRetailCheckoutArchetype } from "../../internal/retail-checkout/createRetailCheckoutArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a handheld barcode scanner or a retail checkout counter. */
export namespace AutoMovieArchetypeRetailCheckout {
  /**
   * Declare a barcode scanner or a checkout counter in its rest pose.
   *
   * A barcode scanner stands on the bottom of its pistol grip with the scan
   * window facing `+Z` and the trigger squeezed along `-Z`. A checkout counter
   * stands on the floor with the belt along `X`, the scanner bed beside it, the
   * customer ledge along `+Z` and the bagging hook beyond the `+X` end. Its
   * `run` channel in metres drives the belt's grip ribs and `slat0`+ contact
   * sites along the belt's oval course toward `+X`.
   *
   * @param params Source location, required `kind`, optional scene ID and the
   *   authored measurements of that kind.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRetailCheckout.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRetailCheckout.Affordance,
    AutoMovieArchetypeRetailCheckout.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createRetailCheckoutArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.counter,
    );
  }

  /**
   * Contact places and articulations of the retail checkout kinds:
   *
   * - `grip`: a scanner's pistol grip, held in a power grip round the handle.
   * - `trigger`: the scanner's trigger lever, pressed along `-Z` by up to the
   *   authored travel.
   * - `triggerPush`: the lever's hollow front, where the index finger pulls,
   *   facing `+Z` and moving with the lever.
   * - `scanWindow`: the scanner's front glass face, facing `+Z`.
   * - `mount`: the scanner's bottom face where it rests in a dock, facing `-Y`.
   * - `belt`: the counter's conveyor belt top, facing `+Y`.
   * - `slat0` and on: travelling contact patches on the belt's oval course,
   *   facing `+Y` with `+X` along the belt's run, driven by the `run` channel.
   * - `scannerTop`: the counter's scanner glass top, facing `+Y`.
   * - `baggingHook`: the top of the bagging hook's straight wire beyond the `+X`
   *   end, where a carrier bag's handles hang before its curl, facing `+Y`.
   * - `customerEdge`: the narrow customer shelf along the `+Z` side, facing
   *   `+Y`.
   */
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

  /**
   * Measurements of a checkout counter, in metres: overall `length`, body
   * `depth` and `height`, the top plate and inlay thicknesses, the recessed
   * toe kick, the belt, the scanner glass, the packing area,
   * the customer ledge and the bagging wire hook.
   */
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
  export type Dimension =
    | BarcodeScannerDimension
    | CheckoutCounterDimension
    | "mass";

  /** What of either kind has a colour of its own. */
  export type Colored = keyof typeof RETAIL_CHECKOUT_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = RETAIL_CHECKOUT_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    RETAIL_CHECKOUT_UNITS;

  /** Measurements of a barcode scanner. */
  export interface IBarcodeScannerParams extends AutoMovieArchetypeDetail.IOptions, Record<
    BarcodeScannerDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the handheld barcode scanner. */
    kind: "barcodeScanner";

    /** Empty mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `retailCheckout`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Measurements of a checkout counter. */
  export interface ICheckoutCounterParams extends AutoMovieArchetypeDetail.IOptions, Record<
    CheckoutCounterDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the retail checkout counter. */
    kind: "checkoutCounter";

    /** Empty mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `retailCheckout`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Source location, required kind and the measurements of that kind. */
  export type IParams = IBarcodeScannerParams | ICheckoutCounterParams;

  /**
   * The kinds of retail checkout:
   *
   * - `barcodeScanner`: a handheld pistol-grip barcode scanner.
   * - `checkoutCounter`: a staffed retail checkout counter.
   */
  export type Kind = "barcodeScanner" | "checkoutCounter";

  /** Lists the kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    barcodeScanner: true,
    checkoutCounter: true,
  });

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<{
    barcodeScanner: Readonly<
      Partial<Record<BarcodeScannerDimension, IAutoMovieModelBand>>
    >;
    checkoutCounter: Readonly<
      Partial<Record<CheckoutCounterDimension, IAutoMovieModelBand>>
    >;
  }> = RETAIL_CHECKOUT_BANDS;

  /**
   * One layout for each kind for display and for callers without a measured
   * product. Its sizes are estimates that an author can state over. Pass it, or
   * your own, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    barcodeScanner: Readonly<Record<BarcodeScannerDimension | "mass", number>>;
    checkoutCounter: Readonly<Record<CheckoutCounterDimension | "mass", number>>;
  }> = RETAIL_CHECKOUT_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a checkout part is made to: any size over that of its kind in {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass" | "headBackWidth" | "headChamfer">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    /** Default `checkoutCounter`. */
    readonly kind?: Kind;

    /**
     * An explicit number of load patches on the straight run. When omitted,
     * each rib carries a contact around the entire loop, including the return.
     */
    readonly slats?: number;

    /** Its mass, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a barcode scanner or a checkout counter as a part whose controls, ports and sites
   * carry the names of {@link Affordance}. Its `base` port is under its middle, and the control
   * `run` is the travel in metres. An explicit `slats` layout limits travel to
   * the length of the counter's belt.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRetailCheckoutPart(params);
  }
}

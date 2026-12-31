import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCardTerminalPart } from "../../../internal/device-forms/declareCardTerminalPart";
import { declarePaymentCardPart } from "../../../internal/device-forms/declarePaymentCardPart";
import { PAYMENT_BUILD } from "../../../internal/payment-hardware/PAYMENT_BUILD";
import { PAYMENT_COLORS } from "../../../internal/payment-hardware/PAYMENT_COLORS";
import { PAYMENT_UNITS } from "../../../internal/payment-hardware/PAYMENT_UNITS";
import { createPaymentHardwareArchetype } from "../../../internal/payment-hardware/createPaymentHardwareArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares the card and the terminal of a payment at a counter. */
export namespace AutoMovieArchetypePaymentHardware {
  /**
   * Declare a card or card terminal lying on height zero.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(
      createPaymentHardwareArchetype(own, seed),
      detail,
      PROP_DETAILS.payment,
    );
  }

  /**
   * A payment card or a card terminal as a composable part, at the sizes of {@link REFERENCE}
   * where the author states no other.
   *
   * Each key of the terminal is a control and a site of its own, by the names of
   * {@link Affordance}. A reference mass holds for the reference sizes, and any other thing
   * weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    const build: IBuild = { ...BUILD, ...params.build };
    return params.kind === "paymentCard"
      ? declarePaymentCardPart(params, REFERENCE.paymentCard, build)
      : declareCardTerminalPart(params, REFERENCE.cardTerminal, build);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kind and what differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind: Kind;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole thing, kilograms. */
    readonly kg?: number;
  }

  /** A payment card or a card terminal. */
  export type Kind = "paymentCard" | "cardTerminal";

  /**
   * - Card: `grip`, `chipEnd`, `magstripe`, `tapFace`.
   * - Terminal: `grip`, `tapZone`, `pinKeys`, `chipMouth`, `swipeMouth`,
   *   `receiptMouth`, `tearBar`, and the key buttons `pin0` to `pin9`,
   *   `pinCancel` and `pinEnter`.
   */
  export type Affordance =
    | "grip"
    | "chipEnd"
    | "magstripe"
    | "tapFace"
    | "tapZone"
    | "pinKeys"
    | "chipMouth"
    | "swipeMouth"
    | "receiptMouth"
    | "tearBar"
    | "pin0"
    | "pin1"
    | "pin2"
    | "pin3"
    | "pin4"
    | "pin5"
    | "pin6"
    | "pin7"
    | "pin8"
    | "pin9"
    | "pinCancel"
    | "pinEnter"
    | `${"pin0" | "pin1" | "pin2" | "pin3" | "pin4" | "pin5" | "pin6" | "pin7" | "pin8" | "pin9" | "pinCancel" | "pinEnter"}Push`;

  /** Sizes and key travel in metres and the mass in kilograms. */
  export type Dimension =
    | "width"
    | "height"
    | "thickness"
    | "depth"
    | "keySize"
    | "keyPitch"
    | "travel"
    | "slotWidth"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * The parts that have a color of their own:
   *
   * - Card: `core`, `faces` (both laminates), `chip`, `stripe`.
   * - Terminal: `housing` (the base, the paper cover and the swipe rail), `slot`
   *   (the layer round the chip slot), `deck`, `screen`, `tearBar`, `keypad`,
   *   `keys`, and the keys `cancel` and `enter`.
   */
  export type Colored =
    | "core"
    | "faces"
    | "chip"
    | "stripe"
    | "housing"
    | "slot"
    | "deck"
    | "screen"
    | "tearBar"
    | "keypad"
    | "keys"
    | "cancel"
    | "enter";

  /** The authored colors, for what an author leaves out. */
  export const COLORS: Readonly<Record<Colored, string>> = PAYMENT_COLORS;

  /**
   * How a card and a terminal are made. A card reads the first four and a
   * terminal the others.
   */
  export interface IBuild {
    /** A laminate on either face, of the card's thickness. */
    film: number;

    /** The round of a corner, of the card's height. */
    corner: number;

    /** The chip on the face, its `y` toward the user. */
    chip: IPatch;

    /** The magnetic stripe on the underside, its `y` toward the user. */
    stripe: IPatch;

    /** The housing under the chip slot, of the height. */
    base: number;

    /** The chip slot's opening, of the height. */
    chipGap: number;

    /** The deck and the paper cover across, of the width, from the left. */
    deck: number;

    /** The swipe slot's opening, of the width; the rail takes the rest. */
    swipeGap: number;

    /** The rail over the chip slot, of the height. */
    rail: number;

    /** The paper cover's depth, of the whole. */
    cover: number;

    /** The receipt slot's opening, of the depth; the deck takes the rest. */
    paperGap: number;

    /** The bevel of the housing's blocks, of the height. */
    bevel: number;

    /** How far the screen's block is thick, of the height. */
    screenRise: number;

    /** The bevel of the screen's block, of its rise. */
    screenBevel: number;

    /** The bar that the receipt is torn on. */
    tearBar: ITearBar;

    /** The screen on the deck, its `y` away from the user, of width and depth. */
    screen: IPatch;

    /** How far a key stands over the deck, in key travels. */
    keyHeight: number;

    /** A key's bevel, in key travels. */
    keyBevel: number;

    /** The keypad's plate beyond its outer keys, of a key's size. */
    keypadRim: number;
  }

  /** The section of the tear bar and its place, of the terminal's height. */
  export interface ITearBar {
    height: number;
    depth: number;

    /** How far it stands over the deck. */
    rise: number;

    /** Its bevel, of its own depth. */
    bevel: number;
  }

  /** A rectangle on a face: its middle and sizes in shares of that face. */
  export interface IPatch {
    x: number;
    y: number;
    width: number;
    height: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = PAYMENT_BUILD;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PAYMENT_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { paymentCard: {}, cardTerminal: {} };

  /**
   * One size of each kind, in metres and kilograms. The card's three sizes are
   * those ISO/IEC 7810 gives an ID-1 card
   * (https://www.iso.org/standard/31432.html); the rest is an estimate.
   */
  export const REFERENCE = {
    paymentCard: {
      width: 0.0856,
      height: 0.05398,
      thickness: 0.00076,
      mass: 0.005,
    },
    cardTerminal: {
      width: 0.08,
      depth: 0.18,
      height: 0.035,
      keySize: 0.014,
      keyPitch: 0.019,
      travel: 0.001,
      slotWidth: 0.062,
      mass: 0.35,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      paymentCard: true,
      cardTerminal: true,
    }),
  } as const;
}

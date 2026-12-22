import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createPaymentHardwareArchetype } from "../../../internal/payment-hardware/createPaymentHardwareArchetype";
import { PAYMENT_UNITS } from "../../../internal/payment-hardware/PAYMENT_UNITS";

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
    return createPaymentHardwareArchetype(params, seed);
  }

  /** A payment card or a card terminal. */
  export type Kind = "paymentCard" | "cardTerminal";

  /**
   * - Card: `grip`, `chipEnd`, `magstripe`, `tapFace`.
   * - Terminal: `grip`, `tapZone`, `pinKeys`, `chipSlot`, `swipeSlot`,
   *   `receiptSlot`, `tearBar`, and the key buttons `pin0` to `pin9`,
   *   `pinCancel` and `pinEnter`.
   */
  export type Affordance =
    | "grip"
    | "chipEnd"
    | "magstripe"
    | "tapFace"
    | "tapZone"
    | "pinKeys"
    | "chipSlot"
    | "swipeSlot"
    | "receiptSlot"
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
    | "pinEnter";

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
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PAYMENT_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { paymentCard: {}, cardTerminal: {} };

  /**
   * One size of each kind, in metres and kilograms. The card's three sizes are
   * those ISO/IEC 7810 gives an ID-1 card
   * (https://www.iso.org/standard/31432.html); the rest is authored, not
   * measured.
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
}

import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { WALLET_UNITS } from "../../../internal/wallet/WALLET_UNITS";
import { createWalletArchetype } from "../../../internal/wallet/createWalletArchetype";

/** Declares a bi-fold wallet with a bill and a card slot in each leaf. */
export namespace AutoMovieArchetypeWallet {
  /**
   * Declare a wallet lying on height zero with its spine on `-X` and its slots
   * open toward `+Z`.
   *
   * @param params Source location, optional scene ID and opening, every main
   *   size and any lesser one.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createWalletArchetype(params, seed);
  }

  /**
   * - `spine`: the pocket-draw pinch.
   * - `flapLeft`, `flapRight`: the pinches at the lower and upper leaf edges.
   * - `billSlot`, `upperBillSlot`: the mouths of the compartments a banknote lies
   *   in, of the lower and the upper leaf.
   * - `cardSlot`, `upperCardSlot`: the mouths of the pockets a card goes into.
   * - `foldHinge`: the upper leaf's turn on the spine, half of the opening,
   *   measured from the opening it was declared with.
   * - `spineTurn`: the spine's turn on the lower leaf, the other half; it follows.
   */
  export type Affordance =
    | "spine"
    | "flapLeft"
    | "flapRight"
    | "billSlot"
    | "cardSlot"
    | "upperBillSlot"
    | "upperCardSlot"
    | "foldHinge"
    | "spineTurn";

  /**
   * Closed sizes in metres, the greatest opening between the leaves in degrees,
   * at most 180, and the mass in kilograms.
   */
  export type MainDimension =
    | "width"
    | "height"
    | "thickness"
    | "foldTravel"
    | "mass";

  /**
   * Lesser sizes in metres, each an authored share of a main one while the
   * author states none. What they leave of a leaf's thickness is the room for
   * banknotes.
   *
   * - `leather`: the thickness of hides, liners, pockets and spine.
   * - `cardGap`: the room between liner and card pocket.
   * - `seam`: the width of the sewn rim of a compartment.
   * - `corner`: the radius of a leaf's corners.
   * - `pocketWidth`, `pocketHeight`: the outer size of a card pocket.
   * - `pocketDrop`: how far a card pocket's middle lies below the leaf's.
   * - `bevel`: the cut of the spine's edges.
   */
  export type LesserDimension =
    | "leather"
    | "cardGap"
    | "seam"
    | "corner"
    | "pocketWidth"
    | "pocketHeight"
    | "pocketDrop"
    | "bevel";

  /** Every size of the wallet. */
  export type Dimension = MainDimension | LesserDimension;

  /** Source location, optional scene ID and opening, and the dimensions. */
  export interface IParams
    extends Record<MainDimension, number>,
      Partial<Record<LesserDimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    /**
     * How far the wallet lies open, degrees, at most `foldTravel`; 0 is closed.
     *
     * @minimum 0
     */
    openAngle: number;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WALLET_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored wallet; not measured. */
  export const REFERENCE = {
    width: 0.11,
    height: 0.09,
    thickness: 0.018,
    foldTravel: 175,
    mass: 0.08,
    openAngle: 0,
  } as const satisfies Omit<IParams, "location" | "id">;
}

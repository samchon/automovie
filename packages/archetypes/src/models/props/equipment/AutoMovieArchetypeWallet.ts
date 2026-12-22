import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { WALLET_UNITS } from "../../../internal/wallet/WALLET_UNITS";
import { createWalletArchetype } from "../../../internal/wallet/createWalletArchetype";

/** Declares a bi-fold wallet with a bill slot and a card slot. */
export namespace AutoMovieArchetypeWallet {
  /**
   * Declare a wallet lying on height zero with its spine on `-X` and its slots
   * open toward `+Z`.
   *
   * @param params Source location, optional scene ID and opening, and every
   *   closed size.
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
   * - `billSlot`: the mouth of the compartment a banknote lies in.
   * - `cardSlot`: the mouth of the pocket a card goes into.
   * - `foldHinge`: the fold, measured from the opening it was declared with.
   * - `spineTurn`: the spine, which follows the fold by half.
   */
  export type Affordance =
    | "spine"
    | "flapLeft"
    | "flapRight"
    | "billSlot"
    | "cardSlot"
    | "foldHinge"
    | "spineTurn";

  /**
   * Closed sizes in metres, the fold's greatest opening in degrees and the mass
   * in kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "thickness"
    | "foldTravel"
    | "mass";

  /** Source location, optional scene ID and opening, and every dimension. */
  export interface IParams extends Record<Dimension, number> {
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

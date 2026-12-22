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
   * Declare a closed wallet lying on height zero with its spine on `-X`.
   *
   * @param params Source location, optional scene ID and every closed size.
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
   * - `billSlot`: where a banknote lies between the leaves.
   * - `cardSlot`: the pocket a card goes into.
   * - `foldHinge`: the fold, closed at zero.
   */
  export type Affordance =
    | "spine"
    | "flapLeft"
    | "flapRight"
    | "billSlot"
    | "cardSlot"
    | "foldHinge";

  /** Closed sizes in metres and the mass in kilograms. */
  export type Dimension = "width" | "height" | "thickness" | "mass";

  /** Source location, optional scene ID and every dimension. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WALLET_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored wallet in metres and kilograms; not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 0.11,
    height: 0.09,
    thickness: 0.018,
    mass: 0.08,
  };
}

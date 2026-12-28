import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareWalletPart } from "../../../internal/table-prop-parts/declareWalletPart";
import { WALLET_COLORS } from "../../../internal/wallet/WALLET_COLORS";
import { WALLET_UNITS } from "../../../internal/wallet/WALLET_UNITS";
import { createWalletArchetype } from "../../../internal/wallet/createWalletArchetype";

/** Declares a bi-fold wallet with a bill and a card slot in each leaf. */
export namespace AutoMovieArchetypeWallet {
  /**
   * Declare a wallet lying shut on height zero with its spine on `-X` and its
   * slots open toward `+Z`. `foldHinge` opens it.
   *
   * @param params Source location, optional scene ID, every main size and any
   *   lesser one.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createWalletArchetype(params, seed);
  }

  /**
   * The wallet as a composable part, the reference wallet where the author states no other.
   *
   * It lies as {@link create} lays it and has the same places and controls. Its spine is a
   * stiff strap: a part has no leather that bows while the wallet is shut and draws flat as it
   * opens. The lesser sizes take their shares unless they are stated, and another wallet
   * weighs by its leather unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWalletPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference wallet, metres and degrees. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass" | "bevel" | "spineBulge">,
          PartMeasure
        >
      >
    > {
    /** Mass of the wallet, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * - `spine`: the pocket-draw pinch.
   * - `leftFlap`, `rightFlap`: the pinches at the lower and upper leaf edges.
   * - `billMouth`, `upperBillMouth`: the mouths of the compartments a banknote lies
   *   in, of the lower and the upper leaf.
   * - `cardMouth`, `upperCardMouth`: the mouths of the pockets a card goes into.
   * - `foldHinge`: the upper leaf's turn on the spine, half of the opening; 0 is
   *   shut.
   * - `spineTurn`: the spine's turn on the lower leaf, the other half; it follows.
   */
  export type Affordance =
    | "spine"
    | "leftFlap"
    | "rightFlap"
    | "billMouth"
    | "cardMouth"
    | "upperBillMouth"
    | "upperCardMouth"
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
   * Lesser sizes in metres, each an estimated share of a main one while the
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
   * - `spineBulge`: how far the spine bows out beyond `width` while the wallet is shut.
   */
  export type LesserDimension =
    | "leather"
    | "cardGap"
    | "seam"
    | "corner"
    | "pocketWidth"
    | "pocketHeight"
    | "pocketDrop"
    | "bevel"
    | "spineBulge";

  /** Every size of the wallet. */
  export type Dimension = MainDimension | LesserDimension;

  /** Source location, optional scene ID and the dimensions. */
  export interface IParams
    extends
      Record<MainDimension, number>,
      Partial<Record<LesserDimension, number>> {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What of the wallet has a colour of its own. */
  export type Colored = keyof typeof WALLET_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = WALLET_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WALLET_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One wallet; its sizes are estimates. */
  export const REFERENCE = {
    width: 0.11,
    height: 0.09,
    thickness: 0.018,
    foldTravel: 175,
    mass: 0.08,
  } as const satisfies Omit<IParams, "location" | "id">;
}

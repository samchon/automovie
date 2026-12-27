import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { COIN_BUILD } from "../../../internal/coin/COIN_BUILD";
import { COIN_COLORS } from "../../../internal/coin/COIN_COLORS";
import { COIN_DRESS } from "../../../internal/coin/COIN_DRESS";
import { COIN_UNITS } from "../../../internal/coin/COIN_UNITS";
import { createCoinArchetype } from "../../../internal/coin/createCoinArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a coin that is flipped, palmed or paid. */
export namespace AutoMovieArchetypeCoin {
  /**
   * Declare a coin lying flat on height zero, obverse up.
   *
   * Use `detail: "high"` to show the reeds round its edge.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(createCoinArchetype(own, seed), detail, COIN_DRESS);
  }

  /**
   * - `edge`: the pinch across the rim.
   * - `faceObverse`, `faceReverse`: the two faces a thumb or table takes.
   */
  export type Affordance = "edge" | "faceObverse" | "faceReverse";

  /** Diameter and thickness in metres and the mass in kilograms. */
  export type Dimension = "diameter" | "thickness" | "mass";

  /** How a coin is struck, in shares of its diameter and thickness. */
  export interface IBuild {
    /** Width of the flat faces inside the rim, of the diameter. */
    face: number;

    /** How far the rim stands over each face, of the thickness. */
    relief: number;

    /** The bevel round both edges. */
    edge: IEdge;
  }

  /** The bevel of a rim. */
  export interface IEdge {
    /** How far it draws the diameter in. */
    inset: number;

    /** Its height, of the thickness. */
    height: number;
  }

  /** The build of a coin whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = COIN_BUILD;

  /**
   * What of a coin has a color of its own:
   *
   * - `rim`: the rim.
   * - `face`: the faces.
   */
  export type Colored = "rim" | "face";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = COIN_COLORS;

  /** Source location, optional scene ID, every dimension and the build. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** How the coin is struck, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    COIN_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One coin in metres and kilograms; its sizes are estimates. */
  export const REFERENCE = {
    diameter: 0.024,
    thickness: 0.002,
    mass: 0.0057,
  } as const satisfies Readonly<Record<Dimension, number>>;

  /**
   * Issued coins by the sizes their issuers state: the quarter dollar of the
   * United States Mint
   * (https://www.usmint.gov/learn/coins-and-medals/circulating-coins/quarter)
   * and the one and two euro coins of the European Central Bank
   * (https://www.ecb.europa.eu/euro/coins/common).
   */
  export const STANDARDS = {
    quarterDollar: { diameter: 0.02426, thickness: 0.00175, mass: 0.00567 },
    oneEuro: { diameter: 0.02325, thickness: 0.00233, mass: 0.0075 },
    twoEuro: { diameter: 0.02575, thickness: 0.0022, mass: 0.0085 },
  } as const satisfies Readonly<
    Record<string, Readonly<Record<Dimension, number>>>
  >;
}

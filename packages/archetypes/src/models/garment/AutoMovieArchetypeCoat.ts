import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { coatStyle } from "../../internal/garment-coat/coatStyle";
import { declareShirt } from "../../internal/garment-shirt/declareShirt";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

/**
 * Open-front coat with long set-in sleeves, a collar and two front pockets.
 * Its torso and sleeves are the cut of {@link AutoMovieArchetypeShirt}. The
 * lapel follows GarmentCode (MIT),
 * https://github.com/maria-korosteleva/GarmentCode. All lengths are in metres.
 */
export namespace AutoMovieArchetypeCoat {
  /** Kinds whose collar meets the lapels at a notch. */
  export type Tailored = "blazer" | "overcoat" | "trench";

  /** Every kind of coat. */
  export type Kind = Tailored | "cardigan" | "casualJacket";

  /** A collar that runs on into the lapels without a notch. */
  export interface IShawl {
    /** Depth of the collar, and of each lapel at the shoulder. */
    readonly width: number;
  }

  /** A collar sewn to the lapels up to the notch between them. */
  export interface ILapel {
    /** Depth of the collar. */
    readonly width: number;
    /** Depth of each lapel at its point. */
    readonly lapel: number;
    /** Length of the collar's end that stays open beside the lapel. */
    readonly notch: number;
  }

  /** A slash pocket in each front. */
  export interface IPocket {
    /** Height of the mouth above the hem. */
    readonly level: number;
    /** Distance of the mouth's middle from the centre front. */
    readonly centre: number;
    /** Length of the mouth. */
    readonly width: number;
    /** Depth of the bag below the mouth. */
    readonly depth: number;
  }

  /**
   * Dimensions every kind has. The torso's length decides between a coat to the
   * hip, the thigh and the knee, and `stations` are its buttons or teeth.
   */
  export interface IBase
    extends Omit<AutoMovieArchetypeShirt.IParams, "collar" | "breastPocket"> {
    readonly pocket: IPocket;
    /**
     * Close the front with a zipper, whose lowest tooth is the first station.
     *
     * @default false
     */
    readonly zip?: boolean;
  }

  /** A coat with notched lapels. */
  export interface ITailored extends IBase {
    readonly kind: Tailored;
    readonly collar: ILapel;
  }

  /** A knitted or light coat with a shawl collar. */
  export interface ICardigan extends IBase {
    readonly kind: "cardigan";
    readonly collar: IShawl;
  }

  /** A jacket with a shirt's collar. */
  export interface ICasualJacket extends IBase {
    readonly kind: "casualJacket";
    readonly collar: AutoMovieArchetypeShirt.ICollar;
  }

  /** Positive cut dimensions. The right side defaults to a mirror of the left. */
  export type IParams = ITailored | ICardigan | ICasualJacket;

  /**
   * Declare a coat that its dressing wears open or fastened.
   *
   * Hands find these sites:
   *
   * - `wear`, the coat from below, and `leftSleeveOpening` and
   *   `rightSleeveOpening`;
   * - `collarLeft`, `collarRight` and `collarBack`, and on every kind but
   *   `casualJacket` `lapelLeft` and `lapelRight`;
   * - `frontEdgeLeft`, `frontEdgeRight`, `hemLeft`, `hemRight` and
   *   `hemCenterBack`;
   * - `leftCuffEdge`, `rightCuffEdge`, `pocketLeft` and `pocketRight`;
   * - with a zipper `zipPull`.
   *
   * A support places the coat by the point midway between its shoulder tips.
   *
   * @param params The measures of the dressed wearer with the coat's ease.
   * @returns The coat's pieces, seams, closures and sites for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    const { kind: _kind, collar: _collar, pocket: _pocket, zip: _zip, ...shirt } = params;
    return declareShirt(location, shirt, coatStyle(params));
  }
}

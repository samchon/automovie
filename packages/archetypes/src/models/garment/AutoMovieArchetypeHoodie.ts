import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSolid,
} from "@automovie/interface";

import { HUEY_HOOD } from "../../internal/garment-hoodie/HUEY_HOOD";
import { declareHoodie } from "../../internal/garment-hoodie/declareHoodie";
import { upperBlock } from "../../internal/garment-shirt/upperBlock";
import type { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

/**
 * Hoodie with long set-in sleeves, a shaped two-piece hood and an optional kangaroo pocket. Its torso
 * and sleeves are the cut of {@link AutoMovieArchetypeShirt}. All lengths are in metres.
 */
export namespace AutoMovieArchetypeHoodie {
  /** Closed in front, or opened by a zipper. */
  export type Kind = "pullover" | "zipUp";

  /** A pocket across the front that both hands enter from the sides. */
  export interface IPocket {
    /** Height of its bottom above the hem. */
    readonly level: number;
    /** Bottom to top. */
    readonly height: number;
    /** Distance between both mouths at the bottom. */
    readonly width: number;
    /** Distance between both mouths at the top. */
    readonly top: number;
  }

  /** The two ends of the cord in the hood's rim, as flat strips. */
  export interface IStrings {
    /** Rim to the free end. */
    readonly length: number;
    readonly width: number;
  }

  /** The outline of a hood. A length is a share of the head's girth unless it says otherwise. */
  export interface IHood {
    /** Degrees the neck seam rises toward the back. */
    readonly angle: number;
    /** Height of the crown above the neck in front. */
    readonly height: number;
    /** How far the rim stands back from the centre front at the top. */
    readonly cutback: number;
    /** Length of the closed front below the rim. */
    readonly closure: number;
    /** How far the back stands out behind the neck. */
    readonly depth: number;
    /** Height of the widest place of the back, of `height`. */
    readonly pitch: number;
    /** How gently the back turns there, the length of both handles. */
    readonly handle: number;
  }

  /** Default proportions of the hood outline. */
  export const HOOD: Readonly<IHood> = HUEY_HOOD;

  /** Dimensions both kinds have. */
  export interface IBase
    extends Omit<
      AutoMovieArchetypeShirt.IParams,
      "collar" | "breastPocket" | "stations" | "button"
    > {
    /** Girth of the wearer's head above the ears, from which the hood is cut. */
    readonly head: number;
    /** The author's own shares of the hood in place of those of {@link HOOD}. */
    readonly hood?: Partial<IHood>;
    /** Omit to leave the fronts bare. */
    readonly pocket?: IPocket;
    /** Absent: the hood has no drawstrings. */
    readonly strings?: IStrings;
    /**
     * Whether the hoodie is put on with the hood around the head. The cut is
     * the same. When false the hood starts behind the back and hangs from the
     * neck.
     */
    readonly hoodUp: boolean;
  }

  /** A hoodie whose front is sewn together. */
  export interface IPullover extends IBase {
    readonly kind?: "pullover";
    readonly stations?: undefined;
    readonly slider?: undefined;
  }

  /** A hoodie that opens in front. */
  export interface IZipUp extends IBase {
    readonly kind?: "zipUp";
    /** Heights of the zipper's teeth above the hem, increasing. */
    readonly stations: readonly number[];
    /**
     * The slider of the zipper, in the frame of the site `zip`: `+X` down the teeth, `+Y` away
     * from the left front and `+Z` out of it. Absent: an estimated metal one with a pull 30 mm
     * long.
     */
    readonly slider?: IAutoMovieGarmentSolid.IBody;
  }

  /**
   * Positive cut dimensions. Without a right side it mirrors the left. A hoodie that
   * states the teeth of a zipper opens in front, and any other is closed.
   */
  export type IParams = IPullover | IZipUp;

  /**
   * Expose the same hem or waist ports as {@link AutoMovieArchetypeShirt.block}.
   * An attached waist leaves the wear site to the lower part.
   */
  export function block(
    params: IParams,
    options?: AutoMovieArchetypeShirt.IBlockOptions,
  ): AutoMovieArchetypeGarment.IBlock {
    return upperBlock(
      params,
      (cut, attached) => declareHoodie(undefined, cut, attached),
      options,
    );
  }

  /**
   * Declare a hoodie with its zipper, if it has one, open.
   *
   * Hands find these sites:
   *
   * - `wear`, the hoodie from below;
   * - `hoodCrown` and `frontHoodEdge`, and `leftDrawstring` and
   *   `rightDrawstring` at the strings' free ends, or without strings at the
   *   lower ends of the rim;
   * - `leftCuffEdge` and `rightCuffEdge`, plus `leftKangarooPocket` and
   *   `rightKangarooPocket` with a pocket;
   * - with a zipper its slider `zip`.
   *
   * A support places the hoodie by the point midway between its shoulder tips.
   *
   * @param params The measures of the dressed wearer with the hoodie's ease.
   * @returns The hoodie's pieces, seams, closures and sites for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return declareHoodie(location, params);
  }
}

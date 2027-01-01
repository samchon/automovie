import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration, IAutoMovieGarmentSolid } from "@automovie/interface";
import { HUEY_HOOD } from "../../internal/templates/garment-compositions/AutoMovieArchetypeHoodie/garment-hoodie/HUEY_HOOD";
import { declareHoodieBlock } from "../../internal/templates/garment-compositions/AutoMovieArchetypeHoodie/garment-hoodie/declareHoodieBlock";
import { declareHoodieDraft } from "../../internal/templates/garment-compositions/AutoMovieArchetypeHoodie/garment-hoodie/declareHoodieDraft";
import { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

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
  export interface IBase<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends Omit<
      AutoMovieArchetypeShirt.IParams<Measure>,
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
  export interface IPullover<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends IBase<Measure> {
    readonly kind?: "pullover";
    readonly stations?: undefined;
    readonly slider?: undefined;
  }

  /** A hoodie that opens in front. */
  export interface IZipUp<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends IBase<Measure> {
    readonly kind?: "zipUp";
    /** Heights of the zipper's teeth above the hem, increasing. */
    readonly stations: readonly Measure[];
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
  export type IParams<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > = IPullover<Measure> | IZipUp<Measure>;

  /**
   * Expose the same hem or waist ports as {@link AutoMovieArchetypeShirt.block}.
   * An attached waist leaves the wear site to the lower part.
   */
  export function block(
    params: IParams<IAutoMovieGarmentDeclaration.Formula>,
    options?: AutoMovieArchetypeShirt.IBlockOptions,
  ): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareHoodieBlock(params, options);
  }

  /**
   * Declare a hoodie with its zipper, if it has one, open.
   *
   * Hands can use `wear`, `hoodCrown`, `frontHoodEdge`, `leftCuffEdge` and `rightCuffEdge`.
   * Drawstrings add `leftDrawstring` and `rightDrawstring` at their free ends.
   * A pocket adds `leftKangarooPocket` and `rightKangarooPocket`.
   * A zipper adds its slider `zip`.
   *
   * A support places the hoodie by the point midway between its shoulder tips.
   *
   * @param params The measures of the dressed wearer with the hoodie's ease.
   * @returns The hoodie's pieces, seams, closures and sites for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams<IAutoMovieGarmentDeclaration.Formula>,
  ): IAutoMovieGarmentDeclaration {
    return declareHoodieDraft(location, params);
  }
}

import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration, IAutoMovieGarmentSolid } from "@automovie/interface";
import { declareCoatBlock } from "../../internal/templates/garment-compositions/AutoMovieArchetypeCoat/garment-coat/declareCoatBlock";
import { declareCoatDraft } from "../../internal/templates/garment-compositions/AutoMovieArchetypeCoat/garment-coat/declareCoatDraft";
import { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

/**
 * Open-front coat with long set-in sleeves, a collar and optional front pockets. Its torso and
 * sleeves are the cut of {@link AutoMovieArchetypeShirt}, with a tailored notched lapel,
 * a shawl collar, or a shirt collar. All lengths are in metres.
 */
export namespace AutoMovieArchetypeCoat {
  /** Kinds whose collar meets the lapels at a notch. */
  export type Tailored = "blazer" | "overcoat" | "trench";

  /** Every named kind of coat. A coat is cut from its measures; its name is optional. */
  export type Kind = Tailored | "cardigan" | "casualJacket";

  /** A collar that runs on into the lapels without a notch. */
  export interface IShawl {
    /** Depth of the collar behind the neck. Without a notch the lapels are as deep at the shoulder. */
    readonly width: number;
    /**
     * Height behind the neck and at the shoulders up to which the collar stands
     * before it turns down. Each lapel turns over from there to the centre front.
     */
    readonly standHeight: number;
    /**
     * How the free edge of each lapel bulges, on a collar without a notch: `out` from
     * the straight line down to the centre front, at `along` of the way from its point,
     * both shares of that line.
     *
     * @default { along: 0.3, out: 0.2 }
     */
    readonly bulge?: { readonly along: number; readonly out: number };
  }

  /** A collar that comes down the fronts and is sewn to the lapels up to the notch between them. */
  export interface ILapel extends Omit<IShawl, "bulge"> {
    /**
     * How far below the sides of the neck the collar meets the lapels, such as the depth
     * of a neckline without lapels.
     */
    readonly gorge: number;
    /** Width of each lapel along its upper edge, from the roll line to its point. */
    readonly lapel: number;
    /** Length of the ends of the collar and of the lapel that stay open beside each other. */
    readonly notch: number;
    /**
     * Degrees between those two ends.
     *
     * @default 45
     */
    readonly notchAngle?: number;
  }

  /** A slash pocket in each front, a slit with a bag behind it. */
  export interface IPocket {
    /** Height of the mouth above the hem. */
    readonly level: number;
    /** Distance of the mouth's middle from the centre front. */
    readonly centre: number;
    /** Length of the mouth. */
    readonly width: number;
    /** Depth of the bag below the mouth. */
    readonly depth: number;
    /** How wide the slit stands open in its middle, of its length. Absent: as on trousers. */
    readonly gap?: number;
    /** Cloths of the lip over which a hand goes in. Absent: as on trousers. */
    readonly plies?: number;
  }

  /** A belt that a loop holds on each side of the back. */
  export interface IBelt<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    /** Height of its lower edge above the hem. */
    readonly level: Measure;
    readonly width: number;
    /** Length around the coat between both ends, which meet at the centre front. */
    readonly girth: number;
    /**
     * How far out the middle of each loop lies, of the way from the centre back to the
     * side seam.
     *
     * @default 0.5
     */
    readonly loop?: number;
    /**
     * A buckle on the left end, in the frame of the site `leftBelt`: `+X` along the end, `+Y`
     * away from the belt and `+Z` out of it. Null: the belt has none, as one that is tied.
     * Absent: an estimated metal frame sized to the belt's width.
     */
    readonly buckle?: IAutoMovieGarmentSolid.IBody | null;
  }

  /**
   * Dimensions every kind has. The torso's length decides between a coat to the
   * hip, the thigh and the knee, and `stations` are its buttons or teeth.
   */
  export interface IBase<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends Omit<
    AutoMovieArchetypeShirt.IParams<Measure>,
    "collar" | "breastPocket"
  > {
    /** Omit for uninterrupted fronts without pocket slits or bags. */
    readonly pocket?: IPocket;
    /**
     * Close the front with a zipper, whose lowest tooth is the first station.
     * Absent or false: it has buttons.
     */
    readonly zip?: boolean;
    /**
     * The slider of the zipper, in the frame of the site `zipPull`: `+X` down the teeth, `+Y`
     * away from the left front and `+Z` out of it. Absent: an estimated metal one with a pull
     * 30 mm long.
     */
    readonly slider?: IAutoMovieGarmentSolid.IBody;
    /**
     * Absent: the coat has no belt. Its dressing fastens the upper corners of both ends
     * as the closure `belt` and the lower ones as `belt.lower`.
     */
    readonly belt?: IBelt<Measure>;
  }

  /** A coat with notched lapels. */
  export interface ITailored<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends IBase<Measure> {
    readonly kind?: Tailored;
    /** Depth below the sides of the neck at which the lapels break. */
    readonly frontDrop: Measure;
    readonly collar: ILapel;
  }

  /** A coat with a shawl collar, such as a knitted or light one. */
  export interface ICardigan<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends IBase<Measure> {
    readonly kind?: "cardigan";
    readonly collar: IShawl;
  }

  /** A jacket with a shirt's collar. */
  export interface ICasualJacket<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends IBase<Measure> {
    readonly kind?: "casualJacket";
    readonly collar: AutoMovieArchetypeShirt.ICollar;
  }

  /**
   * Positive cut dimensions. Without a right side it mirrors the left. The measures of
   * the collar say which collar it is.
   */
  export type IParams<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > = ITailored<Measure> | ICardigan<Measure> | ICasualJacket<Measure>;

  /**
   * Expose the same hem or waist ports as {@link AutoMovieArchetypeShirt.block}.
   * An attached waist leaves the hem sites to the lower part.
   */
  export function block(
    params: IParams<IAutoMovieGarmentDeclaration.Formula>,
    options?: AutoMovieArchetypeShirt.IBlockOptions,
  ): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareCoatBlock(params, options);
  }

  /**
   * Declare a coat that its dressing wears open or fastened.
   *
   * Hands find these sites:
   *
   * - `wear`, the coat from below, and `leftSleeveMouth` and
   *   `rightSleeveMouth`;
   * - `leftCollar`, `rightCollar` and `backCollar`, and with a shawl or a notched
   *   collar `leftLapel` and `rightLapel`;
   * - `frontLeftEdge`, `frontRightEdge`, `leftHem`, `rightHem` and
   *   `backHem`;
   * - `leftCuffEdge` and `rightCuffEdge`, plus `leftPocket` and `rightPocket` with pockets;
   * - with a zipper its slider `zipPull`, and without one the buttons `button0` and so on up
   *   the left front, one for each station, and with a shirt's collar `topButton`;
   * - with a belt `leftBelt` and `rightBelt` at its ends.
   *
   * A support places the coat by the point midway between its shoulder tips.
   *
   * @param params The measures of the dressed wearer with the coat's ease.
   * @returns The coat's pieces, seams, closures and sites for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams<IAutoMovieGarmentDeclaration.Formula>,
  ): IAutoMovieGarmentDeclaration {
    return declareCoatDraft(location, params);
  }
}

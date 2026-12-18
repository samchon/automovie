import { AutoMovieCoreGarmentCompiler } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieResult,
} from "@automovie/interface";

import { declareShirt } from "../../internal/garment-shirt/declareShirt";

/**
 * Open-front shirt with set-in sleeves, drafted as `designs/simon` on
 * `designs/brian` of FreeSewing (MIT), https://github.com/freesewing/freesewing.
 * All lengths are in metres.
 */
export namespace AutoMovieArchetypeShirt {
  /**
   * Arcs from centre front or centre back to the side, one per body
   * quadrant. `AutoMovieHumanGarmentWearer.section` measures skin arcs in
   * this form.
   */
  export interface IQuarters {
    readonly frontLeft: number;
    readonly frontRight: number;
    readonly backLeft: number;
    readonly backRight: number;
  }

  /** A measured body section between the armhole base and the hem. */
  export interface ILevel {
    /** Distance below the armhole base. */
    readonly drop: number;
    /** Skin arcs at this level. */
    readonly arcs: IQuarters;
    /** Signed addition to each arc. */
    readonly ease: IQuarters;
  }

  /** Cut-line offsets from the stitch line. */
  export interface IAllowance {
    /** Side, shoulder, armhole, sleeve, cuff and centre back seams. */
    readonly seam: number;
    readonly neck: number;
    readonly hem: number;
    /** The cuff rim. */
    readonly cuff: number;
  }

  /** Measurements on one side of the body. */
  export interface ISide {
    /** Centre line to shoulder tip. */
    readonly shoulder: number;
    /** Measured upper arm circumference. */
    readonly arm: number;
    /**
     * Additional circumference at the biceps. Fitting the cap to its armhole
     * moves the finished girth a little off the arm with this ease.
     */
    readonly ease: number;
    /** Shoulder tip to cuff end along the outer seam. */
    readonly length: number;
    /** Finished cuff circumference. */
    readonly cuff: number;
    /** Circumference of the largest circular section that must clear the cuff. */
    readonly passage: number;
    /**
     * Degrees the arm hangs below level in the pose the shirt is put on in. Zero,
     * the default, is a level arm.
     */
    readonly lowered?: number;
  }

  /** Positive cut dimensions. The right side defaults to a mirror of the left. */
  export interface IParams {
    readonly left: ISide;
    readonly right?: ISide;
    /** Skin arcs at the chest, level with the armhole base. */
    readonly chest: IQuarters;
    /** Signed addition to each chest arc. */
    readonly chestEase: IQuarters;
    /** Skin arcs at the level of the hem. */
    readonly hip: IQuarters;
    /** Signed addition to each hem arc. */
    readonly hipEase: IQuarters;
    /**
     * Sections between the chest and the hem in increasing drop, such as the
     * waist. The side seam curves in to the narrowest of them, and a shirt that is
     * too narrow at another is refused.
     */
    readonly levels: readonly ILevel[];
    readonly allowance: IAllowance;
    /**
     * Mass per square metre of the fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /** Hem to shoulder tip. */
    readonly torso: number;
    /**
     * Vertical distance from shoulder tip to armpit. With the shoulder and the
     * chest it also shapes the armhole's hollow.
     */
    readonly depth: number;
    /**
     * Degrees the shoulder falls from the neck to its tip, below 90.
     *
     * @default 13
     */
    readonly slope?: number;
    readonly halfNeck: number;
    /** Neck depth at centre front, below the shoulder's tip. */
    readonly frontDrop: number;
    /** Neck depth at centre back, below the shoulder's tip. */
    readonly backDrop: number;
    /** Width of each facing from centre to the front panel. */
    readonly placket: number;
    /** Cuff band depth, included in sleeve length. */
    readonly band: number;
    /** Button heights above the hem, increasing, strictly inside the facing. */
    readonly stations: readonly number[];
    /**
     * Straight pieces each curve and each half cuff is drawn with.
     *
     * @type uint32
     * @minimum 2
     * @maximum 4096
     */
    readonly segments: number;
    /**
     * Widest step between neighbouring vertices along the sewn outlines, metres.
     * A shirt to be worn needs one fine enough to fold. Absent, the pieces keep
     * only the vertices of their outlines.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /**
   * Cut the open shirt, its buttons named as closures but not fastened.
   *
   * Each quarter of the torso takes its own chest, and both faces of a side move
   * alike from there to the waist and the hem. The two halves of a sleeve have
   * one cap between them, as long as the armhole it is set in.
   *
   * A support places the shirt by the point midway between its shoulder tips.
   *
   * @param params The wearer's measures with the shirt's signed ease.
   * @returns The cut, ready for a support, or every finding on the measures.
   */
  export function draft(
    params: IParams,
  ): IAutoMovieResult<IAutoMovieGarmentCut, IAutoMovieArchetypeError, null> {
    return AutoMovieCoreGarmentCompiler.cut(declareShirt(params));
  }
}

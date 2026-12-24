import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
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
   * quadrant. Give a section name instead to size the cut on a wearer.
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
    readonly arcs: string | IQuarters;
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
     * Degrees the arm hangs below level in the pose the shirt is put on in. Zero
     * is a level arm.
     */
    readonly lowered: number;
    /**
     * Degrees the arm reaches before the body in that pose. The sleeve starts flat
     * before and behind that line, so a bent arm is met best by the line to the
     * middle of its forearm. Zero is an arm out to the side.
     */
    readonly forward: number;
    /**
     * Straight distance from the shoulder's tip to where the cuff ends in that pose,
     * shorter than `length` on a bent arm. The sleeve starts drawn up by the rest.
     * Absent: the arm is straight and the cuff ends at `length`.
     */
    readonly reach?: number;
    /**
     * Length of the sleeve's end that is turned up over it, from the cuff's rim
     * to the fold. Absent: the sleeve hangs at its full length.
     */
    readonly rolled?: number;
  }

  /** A collar of a standing band and the leaf that turns down over it. */
  export interface ICollar {
    /** Seam at the neck to the fold. */
    readonly standHeight: number;
    /** Fold to the leaf's free edge. */
    readonly leafWidth: number;
    /**
     * The shirt's `spacing` for the band and the leaf. A worn collar needs a finer one,
     * such as a quarter of `standHeight`, to bend round the neck and turn over. Absent:
     * the shirt's own.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /** Positive cut dimensions. Without a right side it mirrors the left. */
  export interface IParams {
    readonly left: ISide;
    readonly right?: ISide;
    /** Absent: the neckline stays open, without a collar. */
    readonly collar?: ICollar;
    /**
     * Sew a patch pocket to the left chest, half as deep as the armhole. Absent
     * or false: no pocket.
     */
    readonly breastPocket?: boolean;
    /** Skin arcs at the chest, level with the armhole base. */
    readonly chest: string | IQuarters;
    /** Signed addition to each chest arc. */
    readonly chestEase: IQuarters;
    /** Skin arcs at the level of the hem. */
    readonly hip: string | IQuarters;
    /** Signed addition to each hem arc. */
    readonly hipEase: IQuarters;
    /**
     * Sections between the chest and the hem in increasing drop, such as the
     * waist. The side seam curves in to the narrowest of them, and a shirt that is
     * too narrow at another is reported.
     */
    readonly levels: readonly ILevel[];
    readonly allowance: IAllowance;
    /**
     * Mass per square metre of the fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /** What was measured of the fabric besides its density, by which it hangs and folds. */
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    /** What the cuffs are cut from, such as a rib knit. Absent: the same fabric. */
    readonly cuffFabric?: IAutoMovieGarmentFabric;
    /** Hem to shoulder tip. */
    readonly torso: number;
    /**
     * Vertical distance from shoulder tip to armpit. With the shoulder and the
     * chest it also shapes the armhole's hollow.
     */
    readonly depth: number;
    /** Measured degrees the shoulder falls from the neck to its tip, below 90. */
    readonly slope: number;
    readonly halfNeck: number;
    /**
     * Neck depth at centre front, below the sides of the neck. Or the length of the whole
     * neckline between both centre fronts, such as the neck's girth with a collar's ease,
     * and the front is cut as deep as that takes.
     */
    readonly frontDrop: number | { readonly neckline: number };
    /** Neck depth at centre back, below the sides of the neck. */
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
   * Declare a shirt whose buttons its dressing leaves open or fastens.
   *
   * Each quarter of the torso takes its own chest, and both faces of a side move
   * alike from there to the waist and the hem. The two halves of a sleeve have
   * one cap between them, as long as the armhole it is set in.
   *
   * A support places the shirt by the point midway between its shoulder tips.
   *
   * Hands find the sites `leftCuffEdge`, `rightCuffEdge`, `leftCuffButton` and
   * `rightCuffButton`, with a collar `collarLeft`, `collarRight`, `collarBack`
   * and `topButton`, and with a chest pocket `pocketOpeningLeft`.
   *
   * @param params The wearer's measures with the shirt's signed ease.
   * @returns The shirt pieces, seam constraints and closures for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return declareShirt(location, params);
  }
}

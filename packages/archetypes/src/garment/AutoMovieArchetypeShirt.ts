import type {
  IAutoMovieError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { draftShirt } from "../internal/garment-shirt/draftShirt";
import { prepareShirt } from "../internal/garment-shirt/prepareShirt";

/** Open-front shirt with set-in sleeves. All lengths are in metres. */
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
    /** Additional circumference at the biceps. */
    readonly ease: number;
    /** Shoulder tip to cuff end along the outer seam. */
    readonly length: number;
    /** Finished cuff circumference. */
    readonly cuff: number;
    /** Circumference of the largest circular section that must clear the cuff chords. */
    readonly passage: number;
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
     * waist. The side seam runs straight between consecutive levels.
     */
    readonly levels: readonly ILevel[];
    readonly allowance: IAllowance;
    /** World height of the hem, independent of the cut. */
    readonly hemHeight: number;
    /** Mass per square metre of the fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /** Hem to shoulder. */
    readonly torso: number;
    /** Vertical distance from shoulder to armpit. */
    readonly depth: number;
    /** Horizontal inset of the armhole control from its chord midpoint. */
    readonly scoop: number;
    readonly halfNeck: number;
    readonly frontDrop: number;
    readonly backDrop: number;
    /** Width of each facing from centre to the front panel. */
    readonly placket: number;
    /** Cuff band depth, included in sleeve length. */
    readonly band: number;
    /** Increasing heights above the hem, strictly inside the facing. */
    readonly stations: readonly number[];
    /** Number of line segments per quadratic.
     *
     * @type uint32
     * @minimum 2
     * @maximum 4096
     */
    readonly segments: number;
  }

  export interface IDraft {
    readonly pattern: IAutoMovieGarmentPattern;
    readonly seams: readonly IAutoMovieGarmentSeam[];
    readonly closures: readonly IAutoMovieGarmentClosure[];
  }

  /** Directions from shoulder to elbow and elbow to wrist, in world axes. */
  export interface IArm {
    readonly upper: IAutoMovieVector3;
    readonly lower: IAutoMovieVector3;
    /** Distance from shoulder to elbow. */
    readonly elbow: number;
  }

  export interface IPose {
    readonly left: IArm;
    readonly right: IArm;
  }

  export interface IPrepared extends IDraft {
    readonly topology: IAutoMovieGarmentTopology;
    /** Initial XYZ triples in physical particle order, +Y up and +Z forward. */
    readonly positions: Float64Array;
    /** Kinematic starting placement for contact and drape, without collision resolution. */
    readonly pose: (
      arms: IPose,
    ) => IAutoMovieResult<Float64Array, IAutoMovieError, null>;
  }

  /**
   * Draft the open garment in material space, without joining the front edges.
   * Each torso quarter takes its own chest, level and hem arcs. The side seam
   * sits at the chest quadrant boundary and moves at each lower level so
   * both faces share one run between consecutive levels. The two sleeve halves split the biceps so each cap matches
   * its own armhole and the sleeve seam runs agree.
   */
  export function draft(
    params: IParams,
  ): IAutoMovieResult<IDraft, IAutoMovieError, null> {
    const drafted = draftShirt(params);
    if (!drafted.success) return drafted;
    const { pattern, seams, closures } = drafted.value;
    return { success: true, value: { pattern, seams, closures } };
  }

  /** Sew and place the shirt for one pair of arm poses. */
  export function prepare(
    params: IParams,
    arms: IPose,
  ): IAutoMovieResult<IPrepared, IAutoMovieError, null> {
    return prepareShirt(params, arms);
  }
}

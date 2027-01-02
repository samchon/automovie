import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration, IAutoMovieGarmentFabric, IAutoMovieGarmentSolid } from "@automovie/interface";
import { declareDress } from "../../internal/templates/garment-compositions/AutoMovieArchetypeDress/garment-dress/declareDress";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";
import type { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";
import type { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";

/**
 * Dress formed by sewing the shirt torso ({@link AutoMovieArchetypeShirt}, closed or
 * buttoned, sleeved or sleeveless) at the waist to the skirt ({@link AutoMovieArchetypeSkirt}).
 * All lengths are in metres.
 */
export namespace AutoMovieArchetypeDress {
  /** Cut-line offsets shared by bodice and skirt. */
  export interface IAllowance {
    /** Side, shoulder, armhole, waist, sleeve and centre seams. */
    readonly seam: number;
    readonly neck: number;
    readonly hem: number;
    /** The cuff rim on sleeved dresses. Absent: `seam`. */
    readonly cuff?: number;
  }

  /** Waist dart placement on one quarter of the skirt. */
  export interface IDart {
    /** Distance along the waist from the panel centre to the dart's middle. */
    readonly centre: number;
    /** Distance of the dart's apex below the front waist, square to it. */
    readonly depth: number;
  }

  /** Sleeved bodice. */
  export interface ISleevedBodice extends BodiceCommon {
    readonly sleeveless?: false;
    readonly left: AutoMovieArchetypeShirt.ISide;
    readonly right?: AutoMovieArchetypeShirt.ISide;
    /** Cuff band depth, included in sleeve length. */
    readonly band: number;
    /** What the cuffs are cut from, such as a rib knit. Absent: the same fabric. */
    readonly cuffFabric?: IAutoMovieGarmentFabric;
  }

  /** Sleeveless bodice, leaving open armholes. */
  export interface ISleevelessBodice extends BodiceCommon {
    readonly sleeveless: true;
    readonly left: AutoMovieArchetypeShirt.IShoulder;
    readonly right?: AutoMovieArchetypeShirt.IShoulder;
    readonly band?: undefined;
    readonly cuffFabric?: undefined;
  }

  /** The dress bodice above the waist seam. */
  export type IBodice = ISleevedBodice | ISleevelessBodice;

  /** The skirt portion sewn to the bodice at the waist. */
  export interface ISkirt {
    /** Waist to hem. */
    readonly length: number;
    /** Waist to hip notch, above the hem and below all four dart apices. */
    readonly hipDrop: number;
    /** Skin arcs at the hip. */
    readonly hip: string | AutoMovieArchetypeShirt.IQuarters;
    /** Signed addition to each hip arc. */
    readonly hipEase: AutoMovieArchetypeShirt.IQuarters;
    /**
     * Shaping dart placement on each quarter of the skirt, or one placement shared by all
     * four quarters. A dart folds only where the hip exceeds the waist after `inclination`.
     */
    readonly dart: IDart | Record<keyof AutoMovieArchetypeShirt.IQuarters, IDart>;
    /** Lean of each side from the hip in to the waist, degrees. */
    readonly inclination: number;
    /** Ratio of the hem's girth to the hip's; 1 keeps the side straight below the hip. */
    readonly flare: number;
    /** Tilt of the hem across the panel, degrees. Absent: 0. */
    readonly lowAngle?: number;
    /**
     * Ratio of the skirt's waist arc to the bodice's waist arc, at least 1. Absent or 1:
     * fitted waist seam; above 1: gathered skirt eased into the bodice waist.
     */
    readonly gather?: number;
    /** Absent: no skirt pockets. */
    readonly pockets?: AutoMovieArchetypeSkirt.IPockets;
    /** The author's own places of the skirt pockets. */
    readonly mouths?: AutoMovieArchetypeTrousers.IParams["mouths"];
    /** The author's own proportions in place of {@link AutoMovieArchetypeSkirt.BLOCK}. */
    readonly block?: Partial<AutoMovieArchetypeSkirt.IBlock>;
    /**
     * Teeth of a zip that opens the skirt's left side from the hip notch up toward the
     * waist seam, as shares between 0 and 1, each above the last. Absent: sewn left side.
     */
    readonly zip?: readonly number[];
    /**
     * The slider of the side zip, in the frame of the site `zipPull`: `+X` up the side,
     * `+Y` away from the front and `+Z` out of it. Absent: an estimated metal one with a
     * pull 30 mm long.
     */
    readonly slider?: IAutoMovieGarmentSolid.IBody;
    /** What the skirt panels are cut from. Absent: the same fabric as the bodice. */
    readonly fabric?: IAutoMovieGarmentFabric;
  }

  /** Positive cut dimensions of a dress. */
  export interface IParams {
    readonly bodice: IBodice;
    readonly skirt: ISkirt;
    readonly allowance: IAllowance;
    /**
     * Mass per square metre of the fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /** What was measured of the fabric besides its density, by which it hangs and folds. */
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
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
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /**
   * Declare a dress whose bodice and skirt are sewn together at the waist.
   *
   * A support places the dress by the point midway between its shoulder tips.
   *
   * Hands find `wear` at the skirt hem, `leftHem` and `rightHem`, bodice cuff sites
   * (`leftCuffEdge`, `rightCuffEdge`, plus `leftCuffButton` and `rightCuffButton` on open
   * sleeved bodices) or `leftArmhole` and `rightArmhole` when sleeveless, `button0` and so
   * on when `bodice.closed` is false, any collar and pocket sites, and `zipPull` with its
   * slider when `skirt.zip` has teeth. Use `bodice.passages` to request measurements
   * at the open armholes of a sleeveless dress.
   *
   * @param params The bodice and skirt measures with signed ease.
   * @returns The combined bodice and skirt pieces, waist seams, closures and sites.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return declareDress(location, params);
  }

  /** Common bodice measures (shoulder to waist). */
  type BodiceCommon = Omit<
    AutoMovieArchetypeShirt.IParams,
    | "left"
    | "right"
    | "closed"
    | "sleeveless"
    | "band"
    | "cuffFabric"
    | "hemBand"
    | "hemFabric"
    | "hip"
    | "hipEase"
    | "allowance"
    | "density"
    | "fabric"
    | "segments"
    | "spacing"
    | "stations"
  > & {
    /** Skin arcs at the waist, where bodice and skirt are sewn together. */
    readonly waist: string | AutoMovieArchetypeShirt.IQuarters;
    /** Signed addition to each waist arc. */
    readonly waistEase: AutoMovieArchetypeShirt.IQuarters;
    /**
     * Sew both fronts together down the centre front. Absent or true: closed front; false:
     * open front down to the waist fastened at `stations`.
     */
    readonly closed?: boolean;
    /** Button heights above the waist on an open front (`closed: false`). */
    readonly stations?: readonly number[];
  };
}

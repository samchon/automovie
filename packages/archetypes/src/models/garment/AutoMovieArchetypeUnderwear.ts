import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSupport,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import { UNDERWEAR_COVERAGE } from "../../internal/underwear/UNDERWEAR_COVERAGE";
import { UNDERWEAR_CUTS } from "../../internal/underwear/UNDERWEAR_CUTS";
import { declareUnderwear } from "../../internal/underwear/declareUnderwear";

/** Opaque knitted garments next to the skin: a bra, briefs and boxer briefs. */
export namespace AutoMovieArchetypeUnderwear {
  /**
   * Use section names for wearer girths or metres for an independent draft. The names are FreeSewing's, which
   * explains how to take each one: https://freesewing.eu/docs/measurements.
   */
  export interface IMeasures {
    /** Girth of the waist. */
    readonly waist: number | string;

    /** Girth of the hips, where a low waistband sits. */
    readonly hips: number | string;

    /** Fullest girth of the seat. */
    readonly seat: number | string;

    /** Girth of the thigh just below the crotch. */
    readonly upperLeg: number;

    /** Fullest girth of the chest. */
    readonly chest: number | string;

    /** Girth of the neck. */
    readonly neck: number;

    /** Between the tips of the shoulders. */
    readonly shoulderToShoulder: number;

    /** Degrees a shoulder falls from the neck. */
    readonly shoulderSlope: number;

    /** High point of the shoulder down to the bust line. */
    readonly hpsToBust: number;

    /** High point of the shoulder down to the waist at the back. */
    readonly hpsToWaistBack: number;

    /** Waist up to the armpit. */
    readonly waistToArmpit: number;

    /**
     * Waist up to the line where a bra's band sits, below the breasts. `"block"` cuts
     * the bra to the pattern's own line for an unmeasured wearer, a sixth of
     * `hpsToWaistBack` above the waist, as FreeSewing's `bibi` does.
     */
    readonly waistToUnderbust: number | "block";

    /** Waist down to the hips. */
    readonly waistToHips: number;

    /** Waist down to the seat. */
    readonly waistToSeat: number;

    /** Waist down to the top of the thigh. */
    readonly waistToUpperLeg: number;

    /** Along the skin from the back waist between the legs to the front one. */
    readonly crossSeam: number;

    /** The front part of `crossSeam`, up to the middle between the legs. */
    readonly crossSeamFront: number;
  }

  /** How a bra is cut. A width is a share of the wearer's own, below 1 for a cloth that stretches. */
  export interface IBraCut {
    /** Width round the chest, of the chest's girth. */
    readonly chest: number;

    /** Width round the waist, of the waist's girth. */
    readonly waist: number;

    /** Least width at the waist, of the width at the chest. */
    readonly leastWaist: number;

    /** Width across the shoulders, of `shoulderToShoulder`. */
    readonly shoulder: number;

    /** Height of the armhole's lowest point above the waist, of `waistToArmpit`. */
    readonly underarm: number;

    /**
     * Where the hem's width lies from the waist's at 0 to the chest's at 1, with a side
     * that tapers straight to it. `"block"` ends the block's own side at the hem.
     */
    readonly taper: number | "block";

    /** Height of the band, of the neck to the hips. */
    readonly bandHeight: number;

    /** Length of the band, of the hem it is sewn to. */
    readonly bandLength: number;

    /** Where the strap begins, of the shoulder from the neck to its tip. */
    readonly strapFrom: number;

    /** Width of the strap, of the shoulder from the neck to its tip. */
    readonly strapWidth: number;

    /** Depth of the front neckline, of the way to the bust line. */
    readonly neckFront: number;

    /** Depth of the back neckline, of the way to the bust line. */
    readonly neckBack: number;
  }

  /** How briefs are cut. A size is a share of the wearer's own. */
  export interface IBriefsCut {
    /** Every width, of the body's. */
    readonly width: number;

    /** Every height, of the body's. */
    readonly height: number;

    /** Level of the waistband, from the seat at 0 to the hips at 1. */
    readonly rise: number;

    /** Width of the crotch at its narrowest, of the cross seam. */
    readonly gusset: number;

    /** How far the front leg is cut in, of the height above the crotch. */
    readonly frontExposure: number;

    /** How much the back leg shows, from full coverage at 0 to the plain curve at 0.5. */
    readonly backExposure: number;
  }

  /** How boxer briefs are cut. A size is a share of the wearer's own. */
  export interface IBoxerBriefsCut {
    /** Width round the hips. */
    readonly hips: number;

    /** Width round the thigh. */
    readonly leg: number;

    /**
     * Height below the hips, of half the cross seam below them. `"thigh"` ends the crotch
     * at the level of `waistToUpperLeg`.
     */
    readonly height: number | "thigh";

    /** What the front widens downward, of the height it widens over. */
    readonly flare: number;

    /** Height of the waistband above the hips, of the height below them. */
    readonly rise: number;

    /** Width of the crotch piece, of the hips' girth. */
    readonly gusset: number;
  }

  /** The cut of each garment. */
  export interface ICuts {
    readonly bra: IBraCut;
    readonly briefs: IBriefsCut;
    readonly boxerBriefs: IBoxerBriefsCut;
  }

  /** The measures, the cloth and the resolution of a set. */
  export interface IParams {
    readonly measures: IMeasures;

    /**
     * Close sports cut with negative torso ease, a raised armhole
     * and a rise cut from the cross seam. Omit for the source blocks' usual ease.
     * Neither choice changes the cloth, stretch limit or required coverage.
     */
    readonly fit?: "close";

    /** The author's own figures in place of those of the chosen cut in {@link CUTS}. */
    readonly cut?: { readonly [Garment in keyof ICuts]?: Partial<ICuts[Garment]> };

    /**
     * The knitted cloth on this wearer. `at` is the centre of the waist. The
     * pieces are cut narrower than the body, the legs of the boxer briefs for a
     * stretch of 40% (25% for the close cut). The actual fit must still
     * respect `stretch` in every direction.
     */
    readonly support: Omit<IAutoMovieGarmentSupport, "wearer">;

    /**
     * Straight steps of each curved run.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segments: number;

    /**
     * Cloth outside every stitch line.
     *
     * @minimum 0
     */
    readonly allowance: number;

    /**
     * Largest distance between neighbouring vertices along the sewn outlines.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /** The chosen garments as layers of a dressing, inner first, with the skin that they must cover. */
  export interface ISet {
    readonly layers: readonly ILayer[];
    readonly coverage: IAutoMovieGarmentCoverage;
  }

  /** One garment of the set, named by its kind. */
  export interface ILayer extends Omit<IAutoMovieDressing.ILayer, "garment"> {
    readonly garment: IAutoMovieGarmentDeclaration;
  }

  /** The source blocks' own cut and the close sports cut that `fit` names. */
  export const CUTS: Readonly<Record<"block" | "close", ICuts>> = UNDERWEAR_CUTS;

  /** Both regions required to show an opaque sports set in a capture. */
  export const COVERAGE: IAutoMovieGarmentCoverage = UNDERWEAR_COVERAGE;

  /** A sports set of a bra and boxer briefs. */
  export const SPORTS: Readonly<IAutoMovieHumanUnderwear> = {
    top: "bra",
    bottom: "boxerBriefs",
    color: "#124155",
  };

  /**
   * Declare the chosen garments in dressing order, lower layer first.
   *
   * Draw the layers opaquely, and only in a pose whose coverage report
   * succeeds. The report covers the measured pose and not the motion between
   * poses. A garment chosen as `none` leaves its region uncovered.
   *
   * @param params The wearer's measures and the cloth.
   * @param underwear The garments and their colour.
   * @returns The layers and the coverage that a dressing takes.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
    underwear: IAutoMovieHumanUnderwear,
  ): ISet {
    return declareUnderwear(location, params, underwear);
  }
}

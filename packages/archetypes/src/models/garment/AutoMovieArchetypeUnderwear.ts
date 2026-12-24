import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentStretchSet,
  IAutoMovieGarmentSupport,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import { UNDERWEAR_COVERAGE } from "../../internal/underwear/UNDERWEAR_COVERAGE";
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

  /** The measures, the cloth and the resolution of a set. */
  export interface IParams {
    readonly measures: IMeasures;

    /**
     * Close sports cut with negative torso ease, a raised armhole
     * and a rise cut from the cross seam. Omit for the source blocks' usual ease.
     * Neither choice changes the cloth, stretch limit or required coverage.
     */
    readonly fit?: "close";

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

  /** Both regions required to show an opaque sports set in a capture. */
  export const COVERAGE: IAutoMovieGarmentStretchSet["coverage"] = UNDERWEAR_COVERAGE;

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
   * @returns The layers, support and coverage requirements for fitting.
   */
  export function draft(
    location: IAutoMovieCompilerLocation,
    params: IParams,
    underwear: IAutoMovieHumanUnderwear,
  ): IAutoMovieGarmentStretchSet {
    return declareUnderwear(location, params, underwear);
  }
}

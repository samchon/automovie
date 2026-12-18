import { AutoMovieCoreGarmentCompiler } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentSupport,
  IAutoMovieGarmentWearer,
  IAutoMovieHumanUnderwear,
  IAutoMovieResult,
} from "@automovie/interface";

import { declareUnderwear } from "../../internal/underwear/declareUnderwear";

/** Opaque knitted garments next to the skin: a bra, briefs and boxer briefs. */
export namespace AutoMovieArchetypeUnderwear {
  /**
   * The body a set is cut for, in metres. The names are FreeSewing's, which
   * explains how to take each one: https://freesewing.eu/docs/measurements.
   */
  export interface IMeasures {
    /** Girth of the waist. */
    readonly waist: number;

    /** Girth of the hips, where a low waistband sits. */
    readonly hips: number;

    /** Fullest girth of the seat. */
    readonly seat: number;

    /** Girth of the thigh just below the crotch. */
    readonly upperLeg: number;

    /** Fullest girth of the chest. */
    readonly chest: number;

    /** Girth of the neck. */
    readonly neck: number;

    /** Between the tips of the shoulders. */
    readonly shoulderToShoulder: number;

    /** Degrees a shoulder falls from the neck. Defaults to 13. */
    readonly shoulderSlope?: number;

    /** High point of the shoulder down to the bust line. */
    readonly hpsToBust: number;

    /** High point of the shoulder down to the waist at the back. */
    readonly hpsToWaistBack: number;

    /** Waist up to the armpit. */
    readonly waistToArmpit: number;

    /**
     * Waist up to the line where a bra's band sits, below the breasts. Defaults to
     * a sixth of `hpsToWaistBack`.
     */
    readonly waistToUnderbust?: number;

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
     * The knitted cloth on this wearer. `at` is the centre of the waist. The
     * pieces are cut narrower than the body, the legs of the boxer briefs for a
     * stretch of 40 %, so `stretch` must admit what that asks of the cloth.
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

  /** The sports set worn when no underwear is chosen. */
  export const SPORTS: Readonly<IAutoMovieHumanUnderwear> = {
    top: "bra",
    bottom: "boxerBriefs",
    color: "#124155",
  };

  /**
   * Cut the chosen garments, put them on a neutral wearer, the lower one first,
   * and let them follow the skin in every pose.
   *
   * Draw the layers opaquely, and only in a pose whose coverage report
   * succeeds. The report covers the measured pose and not the motion between
   * poses. A garment chosen as `none` leaves its region uncovered.
   *
   * @param wearer The neutral skin.
   * @param params The wearer's measures and the cloth.
   * @param underwear The garments and their colour.
   * @returns The fitted layers with their update for a posed skin, or the
   *   reasons why the wearer cannot take them.
   */
  export function preparePose(
    wearer: IAutoMovieGarmentWearer,
    params: IParams,
    underwear: IAutoMovieHumanUnderwear = SPORTS,
  ): IAutoMovieResult<
    IAutoMovieGarmentStretchFit,
    IAutoMovieArchetypeError,
    null
  > {
    return AutoMovieCoreGarmentCompiler.layer(
      wearer,
      declareUnderwear(params, underwear),
    );
  }
}

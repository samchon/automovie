import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { declareSock } from "../../internal/garment-sock/declareSock";

/**
 * Sock of two equal halves that are sewn together along the profile of the foot
 * and the leg. It fits either foot. All lengths are in metres.
 */
export namespace AutoMovieArchetypeSock {
  /** Cut-line offsets from the stitch line. */
  export interface IAllowance {
    readonly seam: number;
    /** The rim of the cuff. */
    readonly cuff: number;
  }

  /**
   * Finished dimensions. A knit is cut smaller than the leg it stretches over.
   */
  export interface IParams {
    /** Circumference round the ball of the foot. */
    readonly foot: number;
    /** Smallest circumference above the ankle bones. */
    readonly ankle: number;
    /** Circumference of the cuff. */
    readonly cuff: number;
    /** Heel to toe. */
    readonly length: number;
    /** Sole to the level of `ankle`. */
    readonly ankleHeight: number;
    /** Sole to the rim of the cuff. */
    readonly height: number;
    readonly allowance: IAllowance;
    /**
     * Mass per square metre of the fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /**
     * Straight pieces each curve is drawn with.
     *
     * @type uint32
     * @minimum 2
     * @maximum 4096
     */
    readonly segments: number;
    /**
     * Widest step between neighbouring vertices along the sewn outlines, metres.
     * A sock to be worn needs one fine enough to fold. Absent, the pieces keep
     * only the vertices of their outlines.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /**
   * Declare one sock, toe toward `+Z`, held at its cuff.
   *
   * Hands find the sites `cuffLeft` and `cuffRight`, the edges that both thumbs
   * hook, `heel`, `toe`, and `opening`, the mouth the foot goes into.
   *
   * @param params The finished dimensions.
   * @returns The sock's halves, seam and sites for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return declareSock(location, params);
  }
}

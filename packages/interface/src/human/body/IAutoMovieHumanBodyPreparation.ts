import type { IAutoMovieHumanBodyCalibration } from "../anthropometry/IAutoMovieHumanBodyCalibration";
import type { IAutoMovieHumanBodySources } from "../construction/IAutoMovieHumanBodySources";
import type { IAutoMovieHumanHeadLane } from "../head/IAutoMovieHumanHeadLane";
import type { IAutoMovieHumanSkeletonLaw } from "../skeleton/IAutoMovieHumanSkeletonLaw";
import type { IAutoMovieHumanTrunkConnection } from "../construction/IAutoMovieHumanTrunkConnection";
import type { IAutoMovieHumanTrunkConstruction } from "../construction/IAutoMovieHumanTrunkConstruction";
import type { IAutoMovieHumanTrunkNeckSeat } from "../head/IAutoMovieHumanTrunkNeckSeat";

/**
 * Complete production preparation over the original body context, including
 * head, eye and bind metadata.
 *
 * The interface package owns these declarations; AutoMovieHumanBodyPreparation
 * in Human supplies their runtime values.
 */
export namespace IAutoMovieHumanBodyPreparation {
  /**
   * Explicit production preparation adds actual head/eye and whole bind
   * metadata to the same original context.
   */
  export interface IOutput
    extends
      IAutoMovieHumanBodySources.IOriginal,
      IAutoMovieHumanBodySources.ICommon {
    /**
     * Actual completed receiver boundary, requested only by production or
     * legacy body consumers.
     */
    readonly neckConnection: IAutoMovieHumanTrunkConnection.IDefinition;

    /** Same original cut's legacy support interpretation. */
    readonly seat: IAutoMovieHumanTrunkNeckSeat.ISeat;

    /** Actual prepared head, requested by complete. */
    readonly head: IAutoMovieHumanHeadLane.IPrepared;

    /**
     * Placement metadata with actual head records; raw chains remain
     * unrequested.
     */
    readonly standing: IAutoMovieHumanBodyCalibration;

    /** Same original trunk solution and its production metadata. */
    readonly trunkPlacement: IAutoMovieHumanTrunkConstruction.IPlacement;

    /** Complete actual bind skeleton, including head/eye-owned bones. */
    readonly anatomy: IAutoMovieHumanSkeletonLaw.IOutput;
  }
}

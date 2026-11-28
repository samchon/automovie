import type {
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoverySavedSection,
  IAutoMovieRecoverySlabs,
} from "..";
import type { IAutoMovieMeshPlaneContour } from "./IAutoMovieMeshPlaneContour";

/** Callable exact raw-cut binding for a caller-attested saved section. */

export namespace IAutoMovieRecoverySavedSectionCutsBinding {
  /**
   * Input `input` of the operation: Compare a complete saved lineage population
   * with one fresh raw section cut.
   */
  export interface IInput {
    /**
     * Caller-bound saved section and its complete raw contour publication
     * population.
     */
    saved: IAutoMovieRecoverySavedSection;

    /** Fresh raw cut with actual contour and exact emitting face evidence. */
    contours: IAutoMovieMeshPlaneContour[];

    /**
     * Prepared source geometry and original face incidence for recomputing
     * broad support.
     */
    prepared: IAutoMovieRecoveryMeshIncidencePreparation.IResult;

    /** Synchronous checkpoint called when comparing the raw contour records. */
    checkpoint: () => void;
  }

  /**
   * Result of the operation: Compare a complete saved lineage population with
   * one fresh raw section cut.
   */
  export type IResult = IResultBound | IResultRefused;

  /** The success variant of `IResult`. */
  export interface IResultBound {
    /** Successful exact raw-cut comparison. */
    success: true;
    /**
     * Bound station observation with fresh exact face provenance and retained
     * publication metadata.
     */
    value: IAutoMovieRecoverySlabs["sections"][number];
  }

  /** The `type: "refused"` failure variant of `IResult`. */
  export interface IResultRefused {
    /** Refused raw contour binding. */
    success: false;
    /**
     * First source incidence or population comparison failure at this saved
     * station.
     */
    diagnostic: string;
  }
}

import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePopulationSlot } from "../population/IAutoMoviePopulationSlot";

/**
 * Deterministic geometry and compact-member helpers exposed to a shot source
 * builder over borrowed current records.
 */
export interface IAutoMovieSourceOracle {
  /**
   * Binary64 Euclidean distance in meters between finite world-space points.
   * Extreme finite coordinates can overflow a difference or the final norm to
   * infinity.
   */
  distance(left: IAutoMovieVector3, right: IAutoMovieVector3): number;

  /**
   * World-meter height of the topmost world surface at the supplied XZ point, at or
   * below the height that the point states, or zero when there is none.
   */
  groundHeight(point: IAutoMovieSourceOracle.IGroundHeightPoint): number;

  /**
   * Prepare one compiled population and return a reader that regenerates a slot
   * without expanding it. A missing id throws RangeError at the preparation and
   * an index out of range at the read.
   */
  populationSlot(
    population: string,
  ): (
    slot: number,
  ) => IAutoMoviePopulationSlot;
}

/** Named shapes of `IAutoMovieSourceOracle`. */
export namespace IAutoMovieSourceOracle {
  /** The `point` argument of `IAutoMovieSourceOracle.groundHeight`. */
  export interface IGroundHeightPoint {
    /** World X position in metres. */
    x: number;

    /** World Z position in metres. */
    z: number;

    /** World Y from which the ground is sought downward; absent, from above all. */
    below?: number;
  }
}

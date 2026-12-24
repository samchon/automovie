import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFormationSlot } from "../formation/IAutoMovieFormationSlot";
import type { IAutoMovieInstanceSlot } from "../subject/IAutoMovieInstanceSlot";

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
   * Regenerate one compiled formation slot without expanding its population;
   * missing ids or out-of-range indices throw RangeError.
   */
  formationSlot(formation: string, slot: number): IAutoMovieFormationSlot;

  /**
   * Prepare one compiled general-instance set and return a reader that
   * regenerates a slot without expanding its population; a missing id throws
   * RangeError at the preparation and an out-of-range index at the read.
   */
  instanceSlot(instanceSet: string): (slot: number) => IAutoMovieInstanceSlot;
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

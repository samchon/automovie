import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigSymmetryMap } from "./IAutoMovieRigSymmetryMap";

/** A map of a rig onto itself that turns one motion into another. */
export interface IAutoMovieRigSymmetry {
  /** Id among the symmetries. */
  readonly id: string;

  /** The motion of space that belongs to the map, in the root link's frame. */
  readonly map: IAutoMovieRigSymmetryMap;

  /**
   * Links, joints, sites, ends, shares, channels and loose parts that change
   * places. A part that is not listed maps onto itself.
   */
  readonly parts: readonly IAutoMovieRigSymmetry.IPart[];

  /**
   * Coordinates whose value changes when it is mapped. A coordinate that is not
   * listed keeps its value.
   */
  readonly values: readonly IAutoMovieRigSymmetry.IValue[];

  /**
   * Ids of the members of its pairs that the body prefers. Of two equal answers
   * that this map turns into each other, the one that uses them is taken. Absent,
   * the member that is listed first in the rig.
   */
  readonly preferred?: readonly string[];
}
export namespace IAutoMovieRigSymmetry {
  /** One part and its image. */
  export interface IPart {
    /** Id of the part. */
    readonly from: string;

    /** Id of its image. */
    readonly to: string;

    /**
     * What both ids name: a link, site or loose part, a joint, share or channel,
     * or an end. Absent, all of these that have both ids.
     */
    readonly of?: "frame" | "coordinate" | "end";
  }

  /** The value at the image: `factor` times the value plus `offset`. */
  export interface IValue {
    /** The coordinate that is read. */
    readonly coordinate: IAutoMovieRigCoordinate;

    /** Usually -1. */
    readonly factor: number;

    /** Degrees or metres. */
    readonly offset: number;
  }
}

import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";

/**
 * One pose of a rig: values of its coordinates, whatever they turn, slide or drive.
 *
 * A slider, a wheel, a shoulder, the weight of an expression and the depth of a pressed place are
 * all values here. A coordinate that is not listed follows what its couplings tie it to, and
 * rests where nothing does. A listed one keeps its value within its range, and what a coupling
 * would give it is not read.
 */
export interface IAutoMovieRigPose {
  /** Where the root link stands. `null` leaves it at its place at rest. */
  readonly root: IAutoMovieRigidTransform | null;

  /** The values. Of two for one coordinate the last one counts. */
  readonly values: readonly IAutoMovieRigPose.IValue[];
}
export namespace IAutoMovieRigPose {
  /** One coordinate with its value. */
  export interface IValue {
    /** An axis of a joint, or a channel. */
    readonly coordinate: IAutoMovieRigCoordinate;

    /** Its value: degrees for a turn, metres for a slide, else the unit of the channel. */
    readonly value: number;
  }
}

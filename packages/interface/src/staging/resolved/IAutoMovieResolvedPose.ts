import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingVelocity } from "../IAutoMovieStagingVelocity";
import type { IAutoMovieResolvedParted } from "./IAutoMovieResolvedParted";

/**
 * The state of some bodies at one moment, as solves take and return it.
 *
 * Nothing is left out: whoever has it can place every frame that a proof has
 * read.
 */
export interface IAutoMovieResolvedPose {
  /** The bodies. */
  readonly bodies: readonly IAutoMovieResolvedPose.IBody[];
}
export namespace IAutoMovieResolvedPose {
  /** One body. */
  export interface IBody {
    /** Number of the body in the staging. */
    readonly body: number;

    /** Its root link in the world. */
    readonly root: IAutoMovieRigidTransform;

    /** The value of each coordinate, in its own unit. */
    readonly values: Float64Array;

    /** Velocity of the root link, or `null` when it is unknown. */
    readonly velocity: Required<IAutoMovieStagingVelocity> | null;

    /** The rate of each coordinate per second, or `null` when it is unknown. */
    readonly rates: Float64Array | null;

    /** Its links that have come off. Absent, none has. */
    readonly parted?: readonly IAutoMovieResolvedParted[];
  }
}

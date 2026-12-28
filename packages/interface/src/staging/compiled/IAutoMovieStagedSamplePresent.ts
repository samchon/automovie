import type { IAutoMovieStagedBody } from "./IAutoMovieStagedBody";
import type { IAutoMovieStagedLooseMemory } from "./IAutoMovieStagedLooseMemory";

/** The state of a body that exists. */
export interface IAutoMovieStagedSamplePresent {
  /** The variant. */
  readonly type: "present";

  /**
   * Seven numbers for each link in the order of the rig: place x, y, z in the
   * world, metres, then the unit quaternion x, y, z, w into the world.
   */
  readonly frames: Float64Array;

  /**
   * Six numbers for each link when rates were asked for: velocity of its origin
   * in world axes, metres per second, then turning speed in world axes, degrees
   * per second. `null` when they were not.
   */
  readonly velocities: Float64Array | null;

  /** The value of each coordinate, in its own unit. */
  readonly values: Float64Array;

  /** The rate of each coordinate per second, or `null` when not asked for. */
  readonly rates: Float64Array | null;

  /** Points of each loose part in the world, metres, in the order of the rig. */
  readonly loose: readonly Float32Array[];

  /**
   * The velocity of each of these points in world axes, metres per second, or `null`
   * when rates were not asked for. At a cut or a hit it is that of the asked side.
   */
  readonly looseSpeeds: readonly Float32Array[] | null;

  /**
   * The point numbers of the triangles, tetrahedra or pieces of each loose part, or
   * `null` where those of the rig still hold because nothing cut or tore it before.
   */
  readonly cells: readonly (Uint32Array | null)[];

  /**
   * The rest shape that each loose part has reached, x, y, z of each point as the rig states
   * its own, metres. `null` for a part that keeps that of the rig. Absent, every part does, or
   * the sample stands where nobody can go on from. It is known where `memory` is.
   */
  readonly rest?: readonly (Float64Array | null)[];

  /**
   * Opaque simulation resume handles kept for each loose part beside places, speeds
   * and rest shape. `null` for a part without any. Callers that continue from this
   * sample hand each handle back unchanged. Absent, nothing was kept, and a run that
   * begins here starts from the rest shape and the holds of the rig.
   */
  readonly memory?: readonly (IAutoMovieStagedLooseMemory | null)[];

  /**
   * Numbers of the links that have come off for good. Such a link stands in the world by its
   * own numbers in `frames`, and the coordinates of its joint keep their last `values`.
   * Absent, none has.
   */
  readonly parted?: readonly number[];

  /**
   * Numbers of the couplings of the rig that close a loop of joints and have let go for good.
   * Absent, none has.
   */
  readonly opened?: readonly number[];

  /** Last tie states in coupling order, to be advanced with `values`. Absent, no memory was kept. */
  readonly ties?: readonly IAutoMovieStagedBody.ITieState[];
}

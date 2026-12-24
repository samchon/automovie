import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalSegment } from "./IAutoMoviePhysicalSegment";

/**
 * The matter of a jointed body at rest: what each rigid part weighs, where its
 * mass lies and which solids it has.
 *
 * Its frame has +Y up. Each part stands in that frame at rest, metres, and states
 * its mass, its centre, its inertia and its solids in the frame of its own bone.
 * What a part carries for good counts as its own. The rig of the body reads its
 * links from it, and any names of bones serve.
 */
export interface IAutoMoviePhysicalProfile {
  /** Names the body or the model that it was taken from. */
  id: string;

  /**
   * Total mass, kilograms: the sum of the parts.
   *
   * @exclusiveMinimum 0
   */
  mass: number;

  /** Centre of the total mass at rest, metres, in the frame of the body. */
  centerOfMass: IAutoMovieVector3;

  /**
   * The parts, each with a bone of its own, in any order.
   *
   * @minItems 1
   */
  segments: IAutoMoviePhysicalSegment[];

  /**
   * Which part hangs on which. Every part but the root has one parent. The solids
   * of a part and its parent may overlap.
   */
  joints: readonly IAutoMoviePhysicalProfile.IJoint[];

  /** Further pairs of parts whose solids may overlap. Omitted, there are none. */
  collisionExclusions?: IAutoMoviePhysicalProfile.ICollisionExclusion[];

  /** Where the masses and the solids come from, and what was assumed for them. */
  provenance: string;
}

/** Named shapes of `IAutoMoviePhysicalProfile`. */
export namespace IAutoMoviePhysicalProfile {
  /** One part that hangs on another, by the names of their bones. */
  export interface IJoint {
    /** The part that carries. */
    readonly parent: string;

    /** The part that is carried. */
    readonly child: string;
  }

  /** Two parts that may overlap, by the names of their bones. */
  export interface ICollisionExclusion {
    /** One part. */
    a: string;

    /** The other part. */
    b: string;

    /** Why they overlap at rest or in a turn of their joints. */
    reason: string;
  }
}

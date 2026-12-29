import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieEnvironmentCollisionShape } from "./IAutoMovieEnvironmentCollisionShape";
import type { IAutoMovieRouteManner } from "./IAutoMovieRouteManner";
import type { IAutoMovieEnvironmentPlanPoint } from "./declaration/IAutoMovieEnvironmentPlanPoint";

/**
 * A way over the ground for one body of any shape, from one placement to
 * another through solids at rest.
 *
 * The body keeps its own shape. It bears on the ground with its contacts, leans
 * with the plane through them, turns no tighter than it can and goes only in
 * the directions it can go. A placed body has its origin on the ground, `+Y` up
 * and `+Z` ahead.
 *
 * The answer has no seconds. A motion lays its time over the pieces.
 */
export namespace IAutoMovieRoutePlan {
  /** What a route is planned from. */
  export interface IProps {
    /**
     * What stands around, such as both lists of a collision world.
     *
     * The body may bear on every ground listed here, so a ground that it may not
     * use is left out. A ground alone stops nothing above it; the solid under it
     * does. Only what stands at the second {@link at} counts.
     */
    readonly scene: readonly IStanding[];

    /**
     * Second on the scene's clock at which the body leaves; 0 when absent. What
     * stands then counts as standing there for the whole way.
     */
    readonly at?: number;

    /** What goes. */
    readonly body: IBody;

    /** Where it starts. */
    readonly from: IPlacement;

    /** Where it arrives. */
    readonly to: IPlacement;

    /**
     * Least distance from every solid, metres; 0 when absent. What the body stands
     * on or steps over is no such solid.
     *
     * @minimum 0
     */
    readonly clearance?: number;

    /**
     * Distance between neighbouring placements of the search, metres.
     *
     * A passage that leaves less than half of this on each side of the body may be
     * missed. The ground is read at every border that a contact crosses, however
     * narrow the crack or the ridge there. Only the noise of a graded ground is
     * read no closer than half of this. Half of it costs four times the work for
     * a body that is round, and eight times for any other.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing: number;

    /**
     * Greatest number of placements that a search goes on from before it gives up.
     *
     * @type uint32
     * @minimum 1
     */
    readonly most: number;
  }

  /**
   * A shape of the scene and the seconds in which it stands there.
   *
   * A thing that moves is listed once for each place it takes, such as a door
   * leaf closed until second 3 and open from it.
   */
  export interface IStanding extends IAutoMovieEnvironmentCollisionShape {
    /** First second at which it stands there; from the beginning when absent. */
    readonly from?: number;

    /** Second from which it no longer does; to the end when absent. */
    readonly until?: number;
  }

  /** A body that goes, and what it can do. */
  export interface IBody {
    /**
     * Its solid parts in its own frame.
     *
     * @minItems 1
     */
    readonly shapes: readonly IAutoMoviePhysicalShape[];

    /**
     * Where it bears on the ground, in its own frame. One contact leaves it
     * upright. Several lean it with the ground under them.
     *
     * @minItems 1
     */
    readonly contacts: readonly IAutoMovieEnvironmentPlanPoint[];

    /** How it turns and which ways it can go. */
    readonly turning: ITurning;

    /**
     * Steepest ground under a contact, metres of rise for each metre.
     *
     * @minimum 0
     */
    readonly slope: number;

    /**
     * Greatest rise or drop that a contact takes at once, metres. It is also the
     * greatest height between a contact and the plane that the body leans with, and
     * the height of a solid that the body passes over.
     *
     * @minimum 0
     */
    readonly step: number;

    /**
     * Widest place without ground that a contact crosses, metres along its way.
     *
     * @minimum 0
     */
    readonly gap: number;

    /**
     * Travel manners supported by this body beside default floor traversal,
     * each with its physical support and clearance limits. Absent traverses
     * floor-supported links alone.
     */
    readonly manners?: readonly IAutoMovieRouteManner.IManner[];

    /**
     * Deepest water the body may wade through without stopping, metres; 0 or
     * absent treats water as impassable (#8829).
     *
     * @minimum 0
     */
    readonly maxWaterDepth?: number;
  }

  /** The limits of turning. */
  export interface ITurning {
    /**
     * Radius of the tightest curve of the body's origin, metres; 0 turns on the
     * spot.
     *
     * @minimum 0
     */
    readonly radius: number;

    /**
     * The ways it can go, degrees about `+Y` from its own `+Z`: 0 ahead, 90 to its
     * `+X`, 180 back. A body with a radius above 0 goes ahead or back only.
     *
     * @minItems 1
     */
    readonly courses: readonly number[];
  }

  /** A placement that the author states. */
  export interface IPlacement {
    /** World metres. The body stands on the ground nearest in height to `y`. */
    readonly position: IAutoMovieVector3;

    /**
     * Degrees about `+Y`: 0 faces `+Z`, 90 faces `+X`. Absent, a start is 0 and a
     * goal leaves it free.
     */
    readonly heading?: number;
  }

  /** A placement on the ground that was found. */
  export interface IPlace {
    /** The body's origin, world metres. */
    readonly position: IAutoMovieVector3;

    /** Body to world, with the lean. */
    readonly rotation: IAutoMovieQuaternion;

    /** Degrees about `+Y`, as {@link IPlacement.heading}, in `[0, 360)`. */
    readonly heading: number;
  }

  /**
   * One stretch of a route: a line, a part of a circle or a turn on the spot.
   *
   * After the share `u` of it, the body has gone `u * length` and turned
   * `u * turn`. The height and the lean follow the ground.
   */
  export interface IPiece {
    /** Where it begins, the end of the piece before it. */
    readonly from: IPlace;

    /** Where it ends. */
    readonly to: IPlace;

    /** Way it goes, degrees from the body's `+Z` as in {@link ITurning.courses}. */
    readonly course: number;

    /**
     * Length of the origin's way on the plan, metres; 0 turns on the spot.
     *
     * @minimum 0
     */
    readonly length: number;

    /** Turn about `+Y`, degrees, positive from `+Z` to `+X`; 0 is a line. */
    readonly turn: number;

    /** Identifier of the body travel manner used on this piece, when selected from {@link IBody.manners}. */
    readonly manner?: string;
  }

  /** A route that the body can take. */
  export interface IRoute {
    /** The stretches in order; none when the body stands at its goal already. */
    readonly pieces: readonly IPiece[];

    /** Sum of the lengths of the pieces, metres. */
    readonly length: number;

    /**
     * Least distance to a solid along the way, metres. A distance greater than the
     * asked clearance by more than the spacing is not measured further, and this is
     * then that sum.
     */
    readonly clearance: number;
  }

  /** What a body needs at a place and does not find. */
  export type ILimit =
    /** Room between solids, or between a solid and the ground. */
    | "room"
    /** Ground that is flat enough. */
    | "slope"
    /** Ground at nearly the same height. */
    | "step"
    /** Ground at all. */
    | "gap"
    /** Leave to go this way over the ground. */
    | "direction";
}

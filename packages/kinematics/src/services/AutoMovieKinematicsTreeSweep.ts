import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sweepRest } from "../internal/tree-sweep/sweepRest";
import { sweepTree } from "../internal/tree-sweep/sweepTree";

/** Place every link of a body and tell how each coordinate moves it. */
export namespace AutoMovieKinematicsTreeSweep {
  /** Place selected links of a rig at rest, or return null when it needs admission and repair. */
  export function rest(
    rig: IAutoMovieRig,
    links: ReadonlySet<string>,
  ): ReadonlyMap<string, IAutoMovieRigidTransform> | null {
    return sweepRest(rig, links);
  }

  /** What is asked. */
  export interface IProps {
    /** The admitted rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** Its root and its coordinates. */
    readonly pose: IAutoMovieResolvedPose.IBody;

    /** What is computed beside the frames. */
    readonly want: IWant;

    /**
     * The mass of each link by its number, for a caller that sweeps one rig often and
     * knows them. Absent, they are those that the rig states, and assumed where it
     * states none.
     */
    readonly masses?: readonly IAutoMovieRigMass[];
  }

  /** Results beside the frames. An absent one is not computed. */
  export interface IWant {
    /**
     * Numbers of the links that are read. Those above them are computed too, and
     * the numbers of all others are not a number. Absent, all links are read.
     */
    readonly links?: Int32Array;

    /** Velocities of all links, from the velocities of the pose. */
    readonly velocities?: boolean;

    /** Numbers of the links whose change with each coordinate is asked. */
    readonly derivatives?: Int32Array;

    /**
     * Centre of mass, its change with each coordinate, and the matrix that
     * turns speeds into angular momentum.
     */
    readonly mass?: boolean;
  }

  /** The answer. Members that were not asked for are `null`. */
  export interface ISweep {
    /**
     * Seven numbers for each link: place x, y, z in the world, metres, then the
     * unit quaternion x, y, z, w into the world.
     */
    readonly frames: Float64Array;

    /**
     * Six numbers for each link: velocity of its origin in world axes, metres
     * per second, then its turning speed in world axes, degrees per second.
     */
    readonly velocities: Float64Array | null;

    /** One matrix for each asked link, in the order of the request. */
    readonly derivatives: readonly Float64Array[] | null;

    /** What the masses give together. */
    readonly mass: IMass | null;
  }

  /** The common mass of a body. */
  export interface IMass {
    /** Kilograms. */
    readonly mass: number;

    /** Centre of mass in the world, metres. Links that weigh nothing together count alike. */
    readonly centre: IAutoMovieVector3;

    /**
     * Velocity of the centre as the links carry it, metres per second, or `null` where no
     * velocities are asked. What flows in or out of a room of a link adds nothing to it.
     */
    readonly velocity: IAutoMovieVector3 | null;

    /** Three rows with one column for each freedom, like `derivatives`. */
    readonly derivative: Float64Array;

    /**
     * Three rows with one column for each freedom: angular momentum about the
     * centre of mass, kg m squared per second, for one unit of speed.
     */
    readonly turning: Float64Array;
  }

  /**
   * Compute frames, velocities and derivatives in one pass over the links.
   *
   * A matrix has six rows, three for the place in metres and three for the turn
   * in degrees, both in world axes. Its columns are the freedoms: three shifts
   * of the root in metres, three turns of the root in degrees about its origin
   * in world axes, then the coordinates by number, each in its own unit. It is
   * stored by rows. A freedom that cannot move the link has a column of zeros.
   *
   * Values are taken as they are. A value outside its range is not brought back,
   * because whoever asks may want to know how far outside it leads. A joint at a
   * place where two of its axes agree has a derivative like any other.
   *
   * It always has an answer. With `mass`, a link whose mass the rig does not state
   * weighs as much as its solids in water, and with `velocities`, speeds that the
   * pose does not state are 0. A warning of the kind `missing` names each. The cost
   * is one step for each link, and for each asked link one for each joint above
   * it.
   */
  export function sweep(props: IProps): IAutoMovieStagingResult<ISweep> {
    return sweepTree(props);
  }
}

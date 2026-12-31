import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionGround,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareGroundImprint } from "../internal/ground-imprint/prepareGroundImprint";

/** Press moving bodies into yielding ground, such as feet, hooves, tyres and hands. */
export namespace AutoMovieGeometryGroundImprint {
  /** A ground that yields alike everywhere, and the lattice on which it is held. */
  export interface IMaterial {
    /**
     * Depth for each pascal, m/Pa, which is the inverse of the modulus of subgrade
     * reaction; zero for ground that no load presses. A body whose pose states its
     * depth does not read it.
     *
     * @minimum 0
     */
    compliance: number;

    /**
     * Depth below the undisturbed ground at which it is firm, metres.
     *
     * @minimum 0
     */
    depth: number;

    /**
     * Share of the displaced volume that the ground takes up by being compressed. The
     * rest is raised around the print.
     *
     * @minimum 0
     * @maximum 1
     */
    compression: number;

    /**
     * Steepest slope at which loose ground stands, degrees. 90 lets every wall stand.
     *
     * @exclusiveMinimum 0
     * @maximum 90
     */
    repose: number;

    /**
     * Distance of the columns of ground along x and z, metres. They stand at its
     * multiples from the world zero.
     *
     * @exclusiveMinimum 0
     */
    spacing: number;

    /**
     * Height by which a column may stay above what the repose allows, metres. Loose
     * ground slides until no column exceeds it.
     *
     * @exclusiveMinimum 0
     */
    deviation: number;
  }

  /** Triangles of a body at one second. Only its lower side is read. */
  export interface ISurface {
    /** World x, y, z of each vertex in turn, metres. */
    readonly positions: ArrayLike<number>;

    /** Three vertex numbers for each triangle, in any order. */
    readonly indices: ArrayLike<number>;
  }

  /** A body that presses the ground from `start` until `end`. */
  export interface IContact extends IAutoMovieMotionInterval {
    /**
     * The body in its pose at a film second, with the same vertices in the same order
     * at each. It may stand, step, roll or slide.
     *
     * Its motion is known only at the seconds that are asked. A span whose two ends and
     * middle lie within one spacing of each other in turn is not divided further, so what
     * the body does and undoes between them leaves no print. State such a move as contacts
     * of its own.
     */
    readonly surface: (t: number) => ISurface;

    /**
     * Vertical load of the body, newtons. The body then moves straight down or up from
     * its pose until the ground carries it. Absent, its pose states how deep it goes.
     *
     * @minimum 0
     */
    readonly load?: number;
  }

  /** One ground and the bodies that press it. */
  export interface IProps {
    /** The undisturbed ground, of any slope. */
    readonly ground: IAutoMovieMotionGround;

    /** How it yields. */
    readonly material: IMaterial;

    /** The bodies, in any order. */
    readonly contacts: readonly IContact[];
  }

  /** One change of the ground. */
  export interface IPrint {
    /** Number of the contact that pressed or left. */
    readonly contact: number;

    /** Greatest depth below the undisturbed ground among what moved, metres. */
    readonly depth: number;

    /** Film second. */
    readonly time: number;
  }

  /** Inclusive column indices of a print, in spacings from world zero. */
  export interface IExtent {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }

  /** The ground through the film. */
  export interface IPrepared {
    /**
     * The ground at a film second, with what was pressed at that second.
     */
    readonly at: (t: number) => IAutoMovieMotionGround;

    /** Every change of the ground in order of time. */
    readonly prints: readonly IPrint[];

    /** Every moved column, including displaced soil, bounded in the order of the prints. */
    readonly affected?: {
      /** Distance between columns, metres. */
      readonly spacing: number;
      readonly bounds: readonly IExtent[];
    };

    /**
     * By how much the body of a contact stands below its stated pose at a second,
     * metres; negative above it. Zero outside its interval and without a load.
     */
    readonly sunk: (contact: number) => (t: number) => number;
  }

  /**
   * Press bodies of any form into the ground, one second after the other.
   *
   * The ground is a height for each column of a lattice. A body lowers the columns
   * under its lower side to it. With a load it stands where the depths of its columns
   * below the ground they had, over the compliance, add up to that load (a Winkler
   * foundation), so a flat plate sinks by its pressure times the compliance, and the
   * same load does not sink again into its own print. The share that is not compressed
   * rises beside the print, and what stands steeper than the repose slides, once no
   * body presses on it. Ground that was steeper before stays.
   *
   * A moving body is pressed so often that none of its points lies farther than one
   * spacing from where it was pressed before, so a wheel needs one contact for its whole
   * track.
   *
   * @returns The ground through the film. Warnings name a contact that is left out, a
   *   body too thin for the lattice and a load that reaches firm ground. A material
   *   with an impossible number is an error.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieResult<IPrepared, IAutoMovieConstraintError, null> {
    return prepareGroundImprint(props);
  }
}

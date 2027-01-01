import type { ArchetypeDirection } from "./ArchetypeDirection";
import type { ArchetypePoint } from "./ArchetypePoint";

/**
 * One measurement of a finished model, in metres, kilograms and degrees.
 *
 * The vocabulary is the one MuJoCo gives its sensors: `framepos` in a reference frame, the
 * frames' axes, the distance between two geoms, the rangefinder, the joint position, the
 * subtree's mass and its centre.
 *
 * A part is named by its published id. Every `parts` left out means the whole
 * model.
 */
export type ArchetypeReading =
  | ArchetypeReading.IDistance
  | ArchetypeReading.IGap
  | ArchetypeReading.ISiteExtent
  | ArchetypeReading.IExtent
  | ArchetypeReading.IAngle
  | ArchetypeReading.ISize
  | ArchetypeReading.ITravel
  | ArchetypeReading.IStop
  | ArchetypeReading.IDimension
  | ArchetypeReading.IMass
  | ArchetypeReading.IMoment
  | ArchetypeReading.ICrossings
  | ArchetypeReading.IFragments;

/** The measurements of {@link ArchetypeReading}. */
export namespace ArchetypeReading {
  /** From one point to another. */
  export interface IDistance {
    /** Discriminator. */
    type: "distance";

    /** The first point. */
    from: ArchetypePoint;

    /** The second point. */
    to: ArchetypePoint;

    /**
     * Present, the part of the way from `from` to `to` along this direction,
     * negative against it. Absent, the straight distance.
     */
    along?: ArchetypeDirection;
  }

  /** The least clear distance between two groups of solid parts. */
  export interface IGap {
    /** Discriminator. */
    type: "gap";

    /** The parts on one side. */
    from: readonly string[];

    /** The parts on the other side. */
    to: readonly string[];
  }

  /** Signed endpoint of the projection of the complete support polygon. */
  export interface ISiteExtent {
    type: "siteExtent";
    site: string;
    along: ArchetypeDirection;
    end: "min" | "max";
  }

  /** How far parts reach from end to end along a direction. */
  export interface IExtent {
    /** Discriminator. */
    type: "extent";
    /** Select a signed limit instead of the total span. */
    end?: "min" | "max";

    /** The parts measured together. */
    parts?: readonly string[];

    /** The direction. */
    along: ArchetypeDirection;
  }

  /** The angle between two directions, 0 to 180 degrees. */
  export interface IAngle {
    /** Discriminator. */
    type: "angle";

    /** The first direction. */
    from: ArchetypeDirection;

    /** The second direction. */
    to: ArchetypeDirection;
  }

  /** A size a joint or site states about itself. */
  export interface ISize {
    /** Discriminator. */
    type: "size";

    /** The joint's or site's id. */
    site: string;

    /** The field of `IAutoMovieModelPlace`. */
    of:
      | "aperture"
      | "depth"
      | "height"
      | "length"
      | "load"
      | "radius"
      | "reverse"
      | "travel"
      | "width";
  }

  /** A joint's value at the case's state, a follower's included. */
  export interface ITravel {
    /** Discriminator. */
    type: "travel";

    /** The joint's id. */
    joint: string;
  }

  /** Absolute coordinate at the indicated stop, including a nonzero home. */
  export interface IStop {
    type: "stop";
    joint: string;
    end: "travel" | "reverse";
  }

  /** A dimension this variant has. */
  export interface IDimension {
    /** Discriminator. */
    type: "dimension";

    /** The dimension's name. */
    id: string;
  }

  /** Mass. */
  export interface IMass {
    /** Discriminator. */
    type: "mass";

    /** The parts weighed together. */
    parts?: readonly string[];
  }

  /** Moment of inertia of the whole model about a line, kg m², at rest. */
  export interface IMoment {
    /** Discriminator. */
    type: "moment";

    /** A point of the line. */
    through: ArchetypePoint.IFixed;

    /** The line's direction. */
    along: ArchetypeDirection;
  }

  /**
   * How many surfaces the straight segment between two points crosses: 0 from
   * inside a helmet out through its face opening. An edge on the segment counts
   * both its faces, so ask for 0 or for at least 1.
   */
  export interface ICrossings {
    /** Discriminator. */
    type: "crossings";

    /** Where the segment starts. */
    from: ArchetypePoint;

    /** Where it ends. */
    to: ArchetypePoint;

    /** The parts it may cross. */
    parts?: readonly string[];
  }

  /** How many fragments a hit of this energy breaks off; 0 when it holds. */
  export interface IFragments {
    /** Discriminator. */
    type: "fragments";

    /** Kinetic energy, joules. */
    energy: number;
  }
}

import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieHeightRule } from "../../geometry/surface/IAutoMovieHeightRule";

/**
 * Members strewn evenly by the seed over an area, a surface or a volume, such as
 * litter in a yard, limpets on a rock or a school of fish.
 *
 * The place of a member depends on the slots before it alone, so a member added
 * at the end moves no other.
 */
export interface IAutoMoviePopulationLayoutScatter {
  /** The members are strewn by the seed. */
  kind: "scatter";

  /** What they are strewn over. */
  over:
    | IAutoMoviePopulationLayoutScatter.IDisk
    | IAutoMoviePopulationLayoutScatter.IOutline
    | IAutoMoviePopulationLayoutScatter.IEllipsoid
    | IAutoMoviePopulationLayoutScatter.ISurface;

  /**
   * Least distance between two members, metres, before any ground raises them.
   * Where a member finds no such place it takes the freest that it found, and a
   * finding tells how many did. Absent, they may stand in one another.
   *
   * @exclusiveMinimum 0
   */
  apart?: number;

  /**
   * Seed of this layout, which tells it from another scatter of the same
   * population; the population's own seed when absent.
   *
   * @minimum 0
   * @maximum 9007199254740991
   * @type int64
   */
  seed?: number;

  /**
   * World height of the ground that the members lie on, by a rule instead of the
   * surfaces of the world. The height of the anchor is added to it.
   */
  ground?: IAutoMovieHeightRule;
}

/** Named shapes of `IAutoMoviePopulationLayoutScatter`. */
export namespace IAutoMoviePopulationLayoutScatter {
  /** A disk about the origin of the frame. */
  export interface IDisk {
    /**
     * Its radius, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * How far the members fill the space above it, metres; 0 when absent.
     *
     * @minimum 0
     */
    height?: number;
  }

  /** A level area of any outline. */
  export interface IOutline {
    /**
     * Its corners in the frame of the population, in order.
     *
     * @minItems 3
     */
    outline: readonly ICorner[];

    /** Corners of the holes in it, apart from one another; none when absent. */
    holes?: readonly (readonly ICorner[])[];

    /**
     * How far the members fill the space above it, metres; 0 when absent.
     *
     * @minimum 0
     */
    height?: number;
  }

  /** The volume of an ellipsoid about the origin of the frame. */
  export interface IEllipsoid {
    /** Its semi-axes along the axes of the frame, metres, zero or more. */
    radii: IAutoMovieVector3;
  }

  /** A surface of triangles in the frame of the population. */
  export interface ISurface {
    /** Its corners, metres. */
    points: readonly IAutoMovieVector3[];

    /** Three indices of corners for each triangle. */
    triangles: readonly number[];
  }

  /** A corner in plan. */
  export interface ICorner {
    /** Metres along the X axis of the frame. */
    x: number;

    /** Metres along the Z axis of the frame. */
    z: number;
  }
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A surface laid between closed boundary curves: any number of curves of any
 * shape, and any mixture of what is kept across them. One length unit serves
 * the points, the deviation and, as its inverse, the curvatures.
 */
export namespace IAutoMovieSurfacePatch {
  /** The boundaries and the accuracy asked for. */
  export interface IInput {
    /**
     * Closed boundary curves, each as its segments in order, with the patch on
     * the left when it is seen from the outside. One curve bounds a cap, two a
     * band or a spout, three a fork.
     *
     * @minItems 1
     */
    boundaries: readonly (readonly IBoundarySegment[])[];

    /**
     * Largest distance, in the unit of the points, at which the drawn triangles
     * may stand from the smooth surface.
     *
     * @exclusiveMinimum 0
     */
    deviation: number;

    /**
     * Most vertices the caller admits. A patch that needs more is drawn with
     * this many at most and reports the deviation it reached.
     *
     * @minimum 3
     */
    vertices: number;
  }

  /** One segment of a closed boundary, up to the next segment's start. */
  export interface IBoundarySegment {
    /** First point. */
    start: AutoMovieVector3Tuple;

    /**
     * The surface the patch continues across this segment. Absent, the patch
     * keeps the position alone and meets whatever lies there in a crease.
     */
    neighbour?: INeighbour;
  }

  /** What the patch continues of a neighbouring surface along one segment. */
  export interface INeighbour {
    /** Its unit outward normals at the segment's two ends: the patch is tangent. */
    normals: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple];

    /**
     * Sums of its two principal curvatures at the segment's two ends, positive
     * where the surface bends towards its normal; a ball of radius `r` has
     * `-2 / r`. With them the patch keeps the curvature too: along a curve on
     * which two surfaces share their tangent planes, the one part of the second
     * fundamental form still free is the one across the curve, and the sum fixes
     * it. Absent, the patch keeps the tangent plane and leaves the boundary
     * straight across it, as a tube, a cone or a plane does.
     */
    curvatures?: readonly [number, number];
  }

  /** The drawn patch and how well it keeps what was asked. */
  export interface IPatch {
    /**
     * Flat vertex coordinates. The boundaries' points come first, unchanged and
     * in input order.
     */
    positions: number[];

    /** Flat triangle indices, counter-clockwise from the outside. */
    indices: number[];

    /** Flat unit vertex normals, the neighbours' own on kept boundaries. */
    normals: number[];

    /** Largest errors measured on the drawn triangles. */
    errors: IErrors;
  }

  /** The largest error of each kept order. */
  export interface IErrors {
    /**
     * Distance the surface still moved when it was last refined, in the unit of
     * the points: the measured estimate of the deviation. The boundary points
     * themselves are exact. It is null when the vertices ran out before one
     * refinement could be compared, and where the surface did not settle.
     */
    deviation: number | null;

    /**
     * Angle in radians between a neighbour's tangent plane and the drawn
     * triangle on its segment. It is null when no segment keeps a tangent. It
     * includes the turn of the smooth surface within that one triangle.
     */
    tangent: number | null;

    /**
     * Difference of the curvature sums at a boundary vertex, in the inverse of
     * the unit. It is null when no segment keeps a curvature.
     */
    curvature: number | null;
  }
}

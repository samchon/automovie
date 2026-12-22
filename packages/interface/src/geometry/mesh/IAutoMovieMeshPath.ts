import type { IAutoMovieLoftSectionFrame } from "../../construction/assembly/IAutoMovieLoftSectionFrame";
import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";

/**
 * Section-plane inputs and measured loop outputs for path-guided
 * construction. `cut` reads packed millimetre geometry using the supplied plane
 * frames. `read` takes a closed chart loop holding the chart origin; supply at
 * least three points and omit the repeated closing point.
 */
export namespace IAutoMovieMeshPath {
  /** A cross-section frame with an explicit station label in millimetres. */
  export interface IPlane extends IAutoMovieLoftSectionFrame {
    /**
     * An authored millimetre station label. Path comparisons interpolate by
     * these labels, and each plane's origin independently locates the cut.
     */
    station: number;
  }

  /** One facing crest or notch of a polygonal loop in a support direction. */
  export interface IFeature {
    /**
     * Crest marks a support maximum. Notch marks a support minimum facing the
     * same direction.
     */
    kind: "crest" | "notch";

    /** Measured polygon vertex in chart millimetres. */
    point: [number, number];

    /**
     * Projection of the chart point onto the given unit support direction, in
     * millimetres.
     */
    value: number;
  }

  /**
   * Four support limits, axial contact offsets and facing features of a closed
   * loop holding the chart origin.
   */
  export interface IReading {
    /**
     * Coordinates of the maximum U, minimum U, maximum V and minimum V vertices
     * in that order, in millimetres.
     */
    extents: [number, number, number, number];

    /**
     * Perpendicular coordinate of each selected extent vertex, in millimetres.
     * The first loop vertex wins an exact tie.
     */
    touch: [number, number, number, number];

    /**
     * Facing feature lists for +U, -U, +V and -V, with each list ordered by
     * increasing phase from -pi.
     */
    features: [
      IAutoMovieMeshPath.IFeature[],
      IAutoMovieMeshPath.IFeature[],
      IAutoMovieMeshPath.IFeature[],
      IAutoMovieMeshPath.IFeature[],
    ];
  }

  /**
   * Path-plane section with a selected enclosing loop and independent cut and
   * cross-station qualifications.
   */
  export interface ISection {
    /**
     * The original input plane in caller order. Its station label and
     * coordinate tuples remain shared with the caller.
     */
    plane: IAutoMovieMeshPath.IPlane;

    /**
     * Count of admitted closed outer envelopes after bridge processing,
     * including bodies that miss chart origin.
     */
    pieces: number;

    /**
     * First outer contour holding chart origin, in chart millimetres, or null
     * if no contour holds it.
     */
    loop: [number, number][] | null;

    /**
     * Extents, touches and features of the holding loop. Null means no holding
     * loop.
     */
    reading: IAutoMovieMeshPath.IReading | null;

    /**
     * Unit Newell normal in the input mesh frame. It is null when no loop
     * exists or the Newell vector has zero length.
     */
    normal: AutoMovieVector3Tuple | null;

    /**
     * Area centroid of the lifted holding loop in input-frame millimetres. It
     * may be null for missing or degenerate area.
     */
    centroid: AutoMovieVector3Tuple | null;

    /**
     * Half the lifted Newell vector's length, in square millimetres. A missing
     * holding loop gives null.
     */
    area: number | null;

    /**
     * Largest radial distance of a holding-loop vertex from the path point,
     * in millimetres. It is null for a missing loop.
     */
    reach: number | null;

    /** Original slice diagnostics for open, bridged or unclosed chains. */
    flags: string[];

    /**
     * Interior-plane jumps of the selected loop's extents from a line between
     * adjacent station labels.
     *
     * Checks compare signed extrema against station-weighted linear
     * interpolation. Use distinct neighbouring station labels to give that
     * comparison a nonzero interpolation span.
     */
    checks: string[];
  }
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../loft/IAutoMovieLoftSectionFrame";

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

  /** What a path's sections are read for. */
  export interface ICutOptions {
    /**
     * Unit support directions in each plane's own (u, v) chart, by increasing
     * angle. Four axes read a box about the loop, six a hexagon; a limb with
     * three ridges is read along the three.
     */
    directions: readonly (readonly [number, number])[];

    /**
     * Least height, millimetres, by which a crest stands above its neighbouring
     * notches to count as a feature.
     */
    persistence: number;

    /**
     * Admitted departure of an extent or a shoulder from the line between its
     * neighbouring stations, millimetres. A larger one is reported. Omit to
     * check none.
     */
    jump?: number;

    /**
     * Longest gap between the ends of open chains that is closed before the
     * holding loop is chosen, millimetres. Omit to close only ends that meet.
     */
    bridge?: number;
  }

  /**
   * Signed conic shoulder ratio and its millimetre distance scale between two
   * neighbouring support directions, read from a closed section loop.
   */
  export interface ISector {
    /**
     * Signed radial crossing parameter with 0 at the guide chord midpoint and 1
     * at the corner where the two support lines meet. An absent crossing gives
     * null.
     *
     * A centre-to-chord crossing gives a negative ratio. A conic fitting
     * consumer needs an admitted ratio strictly between zero and one.
     */
    rho: number | null;

    /**
     * Millimetre distance from the guide chord midpoint to that corner.
     * Multiplying the ratio by this value produces its signed physical
     * displacement. Null for directions half a turn or more apart, whose
     * support lines meet at no corner between them.
     */
    reach: number | null;
  }

  /**
   * Two conic candidate intervals separated at a measured shoulder crossing of
   * the source polyline.
   */
  export interface IPiece {
    /**
     * Outermost measured shoulder crossing in chart millimetres. A missed
     * segment gives null.
     */
    split: [number, number] | null;

    /**
     * Forward direction of the crossed polyline edge in radians from +U toward
     * +V. It is null when the split is absent.
     */
    angle: number | null;

    /**
     * First-arc then second-arc conic ratios. Either may be null when that
     * sub-arc has no admitted shoulder crossing.
     */
    shoulders: [number | null, number | null];

    /**
     * First-arc then second-arc distance scales in millimetres. A sub-arc can
     * have a finite scale and no crossing ratio.
     *
     * A sub-arc whose support lines fail to meet ahead of its ends has null
     * reach. If the lines meet and the arc misses the shoulder segment, reach
     * is available while the shoulder ratio is null.
     */
    reach: [number | null, number | null];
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
   * Support limits, contact offsets, facing features and shoulder readings of a
   * closed loop holding the chart origin. Every list follows the requested
   * directions.
   */
  export interface IReading {
    /** Largest projection of the loop on each direction, in millimetres. */
    extents: number[];

    /**
     * Position of each selected extent vertex along its support line, a quarter
     * turn from the direction towards +V from +U, in millimetres. The first loop
     * vertex wins an exact tie.
     */
    touch: number[];

    /**
     * Facing features of each direction, ordered by increasing phase from minus
     * half a turn.
     */
    features: IAutoMovieMeshPath.IFeature[][];

    /**
     * Conic shoulder readings, each between a direction and the next, the last
     * between the last direction and the first.
     */
    sectors: IAutoMovieMeshPath.ISector[];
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
     * Count of closed outer envelopes, after any requested bridge, including bodies that miss chart origin.
     */
    pieces: number;

    /**
     * First outer contour holding chart origin, in chart millimetres, or null
     * if no contour holds it.
     */
    loop: [number, number][] | null;

    /**
     * Extents, touches, features and sectors of the holding loop. Null means
     * no holding loop.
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
     * Interior-plane jumps of the selected loop's extents or measured shoulder
     * displacements from a line between adjacent station labels; empty when no
     * jump was asked for.
     *
     * Checks compare signed extrema or `rho * reach` against station-weighted
     * linear interpolation. Use distinct neighbouring station labels to give
     * that comparison a nonzero interpolation span.
     */
    checks: string[];
  }
}

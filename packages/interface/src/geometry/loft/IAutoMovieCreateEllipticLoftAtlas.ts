import type { IAutoMovieBicubicAtlasGeometry } from "../../model/IAutoMovieBicubicAtlasGeometry";
import type { IAutoMovieEllipticLoft } from "../../model/IAutoMovieEllipticLoft";
import type { IAutoMoviePlaneFrame } from "../primitive/IAutoMoviePlaneFrame";

/**
 * Open lateral bicubic geometry from cubic elliptic-section profiles.
 *
 * Profiles and the circular-arc bound use model-local metres. Angular U runs
 * clockwise and V follows the stations, upwards in Y or through authored plane
 * frames. The producer validates positive radii,
 * adjacent stations and exact shared endpoints. The caller owns C1 continuity,
 * source fit and end caps.
 */
export namespace IAutoMovieCreateEllipticLoftAtlas {
  /**
   * Inputs for a shared bicubic atlas from cubic centre and ellipse-radius
   * profiles. Each section is drawn by the least number of equal arcs, a
   * multiple of four, that keeps it within the tolerance of its ellipse. An arc
   * of t radians is the tangent-matching cubic with the handle 4/3 tan(t / 4),
   * whose radius departs from the unit circle by less than 2/27 sin^6(t / 4) /
   * cos^2(t / 4), 0.000273 for four arcs: x(u)^2 + z(u)^2 - 1 has its extrema at
   * u (1 - u) = 1/6. Applying the diagonal ellipse scale bounds the section's
   * Hausdorff deviation by that number times its largest half-axis. This error
   * is separate from that of the later triangles and from any observation error. Clockwise angular U and increasing physical Y make U
   * cross V outward. Adjacent spans share coefficient identity at equal
   * endpoints; each patch keeps its own analytic normal fan so a C0-only axial
   * join retains both limits. C1 remains the caller's constraint rather than an
   * inferred property.
   */
  export interface IInput {
    /**
     * Borrowed cubic centre and radius profiles in model-local metres. Supply
     * increasing adjacent Y spans and exact shared endpoint controls. The
     * constructed Y rows preserve both source station endpoints.
     */
    loft: IAutoMovieEllipticLoft;

    /**
     * One plane frame for each station, metres: a section's X runs along `u`
     * and its Z along `v`, from the frame's origin. Lay a trunk
     * down or bend a neck with them.
     *
     * The sections advance against `n`, so a level frame of an upright loft has
     * `u` = +X, `v` = +Z and `n` = -Y. Between two stations the plane turns
     * about the one axis that joins them and its origin leaves and arrives
     * square to the sections; the intervals then only name the stations. Each
     * frame lies ahead of the one before, less than half a turn away. Omit the
     * frames for level sections at their physical Y.
     */
    frames?: readonly IAutoMoviePlaneFrame[];

    /**
     * Nonblank identity copied into the atlas to namespace physical topology;
     * it does not transform coordinates.
     */
    topologyDomain: string;

    /**
     * Most that a section may depart from its ellipse, metres, and then the
     * atlas-to-triangle tolerance that is forwarded for later tessellation. The
     * two errors add up. Later atlas admission also requires millimetre
     * conversion.
     *
     * @exclusiveMinimum 0
     */
    tolerance: number;

    /**
     * Positive safe-integer cell budget forwarded to atlas tessellation; this
     * producer does not tessellate or spend it.
     *
     * @exclusiveMinimum 0
     * @type int64
     * @maximum 9007199254740991
     */
    maxCells: number;

    /**
     * Positive safe integer preserved in the generated recipe. The producer
     * accepts one and two. Model atlas admission before realization requires at
     * least three.
     *
     * @exclusiveMinimum 0
     * @type int64
     * @maximum 9007199254740991
     */
    maxVertices: number;
  }

  /**
   * The generated bicubic lateral atlas and its independent circular-cubic
   * approximation bound. Both the geometry record and all coefficient/boundary
   * arrays are newly owned by the caller. The producer validates profiles and
   * budgets; subsequent atlas admission and tessellation remain separate
   * operations.
   */
  export interface IResult {
    /**
     * New mutable open lateral bicubic atlas in the loft frame, with shared
     * coefficient identities and per-patch normal fans; no end caps or triangle
     * buffers are created.
     */
    geometry: IAutoMovieBicubicAtlasGeometry;

    /**
     * Arcs around each section, a multiple of four. The patches of a span follow
     * each other around it from +X through -Z, and the spans follow each other.
     */
    arcs: number;

    /**
     * Metre bound: the bound for one arc of the unit circle times the largest
     * radius Bernstein control and the largest length of a turning axis's
     * controls, one without a turn, with a minimum of `Number.MIN_VALUE`. It bounds the circular-cubic section
     * approximation independently of tessellation and source fitting.
     */
    arcDeviationBound: number;
  }
}

import type {
  IAutoMovieFitSubdivisionLimit,
  IAutoMovieGeometryError,
  IAutoMovieInterpolateMonotone,
  IAutoMovieMesh,
  IAutoMovieMeshSweep,
  IAutoMovieParameterizeSweepSection,
  IAutoMovieResult,
  IAutoMovieSubdivisionStencil,
  IAutoMovieSweep,
  IAutoMovieSweepPath,
  IAutoMovieSweepSection,
  IAutoMovieSweepSectionSketch,
  IAutoMovieSweepSpine,
} from "@automovie/interface";

import { interpolateMonotone as interpolateMonotoneImplementation } from "../../internal/monotone-cubic/interpolateMonotone";
import { fitSubdivisionLimit as fitSubdivisionLimitImplementation } from "../../internal/subdivision-limit/fitSubdivisionLimit";
import { solveSubdivisionLimit as solveSubdivisionLimitImplementation } from "../../internal/subdivision-limit/solveSubdivisionLimit";
import { stencilSubdivisionLimit as stencilSubdivisionLimitImplementation } from "../../internal/subdivision-limit/stencilSubdivisionLimit";
import { compileSweepProfile as compileSweepProfileImplementation } from "../../internal/sweep-form/compileSweepProfile";
import { frameSweepSpine as frameSweepSpineImplementation } from "../../internal/sweep-form/frameSweepSpine";
import { loadSweepSpine as loadSweepSpineImplementation } from "../../internal/sweep-form/loadSweepSpine";
import { meshSweep as meshSweepImplementation } from "../../internal/sweep-form/meshSweep";
import { orientSweep as orientSweepImplementation } from "../../internal/sweep-form/orientSweep";
import { parameterizeSweepSection as parameterizeSweepSectionImplementation } from "../../internal/sweep-form/parameterizeSweepSection";
import { pathSweepTransport as pathSweepTransportImplementation } from "../../internal/sweep-form/pathSweepTransport";
import { sampleSketchSection as sampleSketchSectionImplementation } from "../../internal/sweep-form/sampleSketchSection";
import { transportSweepSpine as transportSweepSpineImplementation } from "../../internal/sweep-form/transportSweepSpine";
import type { IAutoMovieOrientSweep } from "./IAutoMovieOrientSweep";
import type { IAutoMovieSolveSubdivisionLimit } from "./IAutoMovieSolveSubdivisionLimit";
import type { IAutoMovieSweepOrientation } from "./IAutoMovieSweepOrientation";
import type { IAutoMovieSweepTransport } from "./IAutoMovieSweepTransport";

/** Sections carried along a path, and the limit surface of quad cages. */
export namespace AutoMovieGeometrySweep {
  /**
   * Compile a positive scale over the full spine.
   *
   * Require positive values on increasing knots spanning `0` to `1`. Between two
   * knots the curve stays between their values.
   *
   * @param entries Positive values on increasing knots from u 0 to 1
   * @param what The scale's diagnostic name
   * @returns The compiled profile
   * @throws Error for a profile that does not span the spine or invalid
   *   knot/value data
   */
  export function compileSweepProfile(
    entries: readonly IAutoMovieSweep.IKnot[],
    what: string,
  ): (u: number) => number {
    return compileSweepProfileImplementation(entries, what);
  }

  /**
   * Fit quad controls to Catmull-Clark limit targets.
   *
   * Use consistent manifold quads and one packed target per vertex. Pinned
   * controls keep their targets. Return the largest unpinned residual after
   * the extent-scaled tolerance or iteration limit. Invalid indices, isolated
   * vertices and invalid boundary valences throw.
   *
   * The limit stencil follows Halstead, Kass and DeRose (1993).
   *
   * @param props.faces Quads as four vertex indices, a manifold with consistent
   *   winding; only read.
   * @param props.targets Packed target points `[x, y, z, ...]`, one per vertex;
   *   only read.
   * @param props.pinned Whether each vertex keeps its target as its control
   *   position; omitted, none.
   * @returns The packed control positions and the largest remaining residual of
   *   an unpinned vertex, in the targets' unit.
   * @throws Error when a face is not a quad, an index is out of range, a vertex
   *   belongs to no face, or a vertex has other than zero or two boundary
   *   edges.
   */
  export function fitSubdivisionLimit(
    props: IAutoMovieFitSubdivisionLimit.IProps,
  ): IAutoMovieFitSubdivisionLimit.IResult {
    return fitSubdivisionLimitImplementation(props);
  }

  /**
   * Compile a spine curve, tangent and rotation-minimizing frames.
   *
   * Use centripetal Catmull-Rom interpolation from Yuksel, Schaefer and Keyser
   * (2011) and the double-reflection transport of Wang, Juttler, Zheng and Liu
   * (2008). Authored end tangents set direction.
   *
   * @param spine The spine, only read.
   * @returns The compiled path, with a warning at each point where it turns back or that
   *   falls on the one before, and at a normal or end tangent that gives no direction. It
   *   fails when the points are all one place.
   */
  export function frameSweepSpine(
    spine: IAutoMovieSweepSpine,
  ): IAutoMovieResult<IAutoMovieSweepPath, IAutoMovieGeometryError, null> {
    return frameSweepSpineImplementation(spine);
  }

  /**
   * Build a shape-preserving cubic interpolant using Fritsch and Carlson
   * (1980).
   *
   * Open knots extend flat and periodic knots wrap across the seam. A single
   * knot gives a constant. Empty, nonfinite or unordered knots, mismatched
   * values and an invalid period throw.
   *
   * @param props.knots Abscissae, finite and strictly increasing.
   * @param props.values Ordinates, one per knot, finite.
   * @param props.period Repeat length of a periodic curve; omitted, the curve
   *   is open.
   * @returns The interpolant, which evaluates in constant time after a binary
   *   search over the knots.
   * @throws Error when the knots are empty, unsorted or not finite, the values
   *   do not match them, or a period does not exceed the knot span.
   */
  export function interpolateMonotone(
    props: IAutoMovieInterpolateMonotone.IProps,
  ): (x: number) => number {
    return interpolateMonotoneImplementation(props);
  }

  /**
   * Prepare a spine transport from the authored path.
   *
   * The frame table is optional. Findings locate their cause on the authored spine, as
   * those of `frameSweepSpine` do.
   *
   * @param spine The spine, only read.
   * @param frames Whether the transport builds its frame table.
   * @returns The updated transport or the originating geometry finding.
   */
  export function loadSweepSpine(
    spine: IAutoMovieSweepSpine,
    frames: boolean,
  ): IAutoMovieResult<IAutoMovieSweepTransport, IAutoMovieGeometryError, null> {
    return loadSweepSpineImplementation(spine, frames);
  }

  /**
   * Triangulate a sweep with normals and metric UVs.
   *
   * Each loop is carried from station to station point by point, holes included. The
   * rows and the points of a curved loop are the fewest that keep the drawn walls within
   * the deviation, unless they are stated. A polygon keeps its corners.
   *
   * A bend tighter than the section on its inner side folds the walls. The mesh is then
   * the value of a failure that names the place and the largest share of the section
   * that fits there.
   *
   * @param props.sweep The sweep, only read.
   * @param props.deviation Largest distance of the drawn walls from the form in metres;
   *   omitted, the one that a picture shows nothing of.
   * @param props.rows Spine parameters of the rings, at least two, strictly
   *   increasing from 0 to 1; omitted, as the deviation asks.
   * @param props.columns Points per loop for a section that is not a polygon, at least
   *   3; omitted, as the deviation asks.
   * @param props.caps Whether to close both ends; omitted, true.
   * @param props.shading `flat` or `smooth`; omitted, `flat`.
   * @param props.joints Weights of the joints along the spine, which give the mesh its
   *   skin; omitted, it has none.
   * @returns A new mesh with normals and metric UVs, or what the spine, a station, the
   *   scale or a row lacks.
   */
  export function meshSweep(
    props: IAutoMovieMeshSweep.IProps,
  ): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, IAutoMovieMesh | null> {
    return meshSweepImplementation(props);
  }

  /**
   * Prepare in-place station rotations for the sweep's section planes.
   *
   * Use the transported frame or the fixed start basis. Added turns
   * interpolate as in Hyun et al. (2005) and hold beyond the end stations.
   *
   * @param props.transport What gives the spine's frames; only read.
   * @param props.knots The stations' `at`, strictly increasing; only read.
   * @param props.fixed Whether the carried frame keeps the first frame's axes.
   * @returns The orientation, every station without a rotation until written.
   */
  export function orientSweep(
    props: IAutoMovieOrientSweep.IProps,
  ): IAutoMovieSweepOrientation {
    return orientSweepImplementation(props);
  }

  /**
   * Parameterize a retained section curve on the wrapped interval `[0, 1)`.
   *
   * Each segment occupies an equal parameter span. Use the uniform cubic basis
   * of Piegl and Tiller (1997) for B-splines. Reject invalid half-axes or
   * exponents, and invalid point counts.
   *
   * @param section The section, only read and retained by the returned closure.
   * @returns The point at a parameter, and the number of segments.
   * @throws Error when a superellipse half-axis is not positive or an exponent
   *   lies outside 1 to 20, or a B-spline or polygon has fewer than three
   *   points, or a Bezier curve's point count is not a positive multiple of
   *   three.
   */
  export function parameterizeSweepSection(
    section: IAutoMovieSweepSection,
  ): IAutoMovieParameterizeSweepSection.IResult {
    return parameterizeSweepSectionImplementation(section);
  }

  /**
   * Expose an updated, framed transport as a path reader.
   *
   * Queries see later updates to the retained transport. Length is captured at
   * wrapping.
   *
   * @param transport An updated transport with frames, retained.
   * @returns The path.
   */
  export function pathSweepTransport(
    transport: IAutoMovieSweepTransport,
  ): IAutoMovieSweepPath {
    return pathSweepTransportImplementation(transport);
  }

  /**
   * Sample one mixed-degree sketch section at a loop parameter.
   *
   * Parameters wrap modulo one turn. The result holds the section point,
   * exact derivative with respect to the loop parameter, and the start-knot
   * sharpness of the containing segment. Positions and derivatives are metres
   * and metres per turn.
   *
   * @param section Sketch section, only read.
   * @param at Loop parameter in turns; finite and wrapped modulo one.
   * @returns Point, derivative and sharpness.
   * @throws Error when the loop is not closed, a weight is not positive, a
   *   segment is degenerate or the parameter is not finite.
   */
  export function sampleSketchSection(
    section: IAutoMovieSweepSectionSketch,
    at: number,
  ): IAutoMovieSweepSectionSketch.ISample {
    return sampleSketchSectionImplementation(section, at);
  }

  /**
   * Fit Catmull-Clark controls in place while keeping pinned targets.
   *
   * Overwrite the caller's scratch and positions. Return the largest free
   * residual in target units, which lies within the extent-scaled tolerance where
   * the targets can be met. Elsewhere the nearest controls found stay. Return zero
   * when all targets are held.
   *
   * @param props.stencil Limit stencils of the cage; only read.
   * @param props.targets Packed targets `[x, y, z, ...]`; only read.
   * @param props.free 1 for each vertex to solve, 0 for one held at its target;
   *   only read.
   * @param props.positions Receives the controls, `3 * count` numbers.
   * @param props.scratch A second buffer of the same length, overwritten.
   * @returns The largest remaining residual of a free vertex, in the targets'
   *   unit; 0 when none is free.
   */
  export function solveSubdivisionLimit(
    props: IAutoMovieSolveSubdivisionLimit.IProps,
  ): number {
    return solveSubdivisionLimitImplementation(props);
  }

  /**
   * Prepare Catmull-Clark limit stencils for a consistently wound quad cage.
   *
   * Use the interior rule of Halstead, Kass and DeRose (1993) and the boundary
   * cubic B-spline rule. Invalid quad indices, isolated vertices and boundary
   * valences other than zero or two throw.
   *
   * @param faces Quads as four vertex indices, a manifold with consistent
   *   winding; only read.
   * @param count Number of vertices.
   * @returns The stencils.
   * @throws Error when a face is not a quad, an index is out of range, a vertex
   *   belongs to no face, or a vertex has other than zero or two boundary
   *   edges.
   */
  export function stencilSubdivisionLimit(
    faces: ReadonlyArray<readonly number[]>,
    count: number,
  ): IAutoMovieSubdivisionStencil {
    return stencilSubdivisionLimitImplementation(faces, count);
  }

  /**
   * Allocate a spine transport for at least two points.
   *
   * Use centripetal Catmull-Rom from Yuksel, Schaefer and Keyser (2011) and
   * optional double-reflection frames from Wang, Juttler, Zheng and Liu
   * (2008). A point where the path turns back takes the direction in which it goes on.
   *
   * @param count Number of spine points, at least two.
   * @param frames Whether to build the frame table; a curve sampled for points
   *   only omits it.
   * @returns The transport, its arrays zero until written.
   * @throws Error when `count` is below two; and from `update` when all points lie
   *   in one place.
   */
  export function transportSweepSpine(
    count: number,
    frames: boolean,
  ): IAutoMovieSweepTransport {
    return transportSweepSpineImplementation(count, frames);
  }
}

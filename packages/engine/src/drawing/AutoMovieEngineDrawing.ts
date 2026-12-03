import type {
  AutoMovieDrawingProjection,
  AutoMovieDrawingRole,
  AutoMovieDrawingScheduleSubject,
  AutoMovieQuantityBasis,
  AutoMovieQuantitySubject,
  AutoMovieQuantityUnit,
  IAutoMovieBoundaryFace,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieConnectorLanding,
  IAutoMovieConnectorSection,
  IAutoMovieDeriveDrawing,
  IAutoMovieDeriveDrawingSchedule,
  IAutoMovieDraftDrawingLines,
  IAutoMovieDrawing,
  IAutoMovieDrawingAnnotation,
  IAutoMovieDrawingAnnotationSpec,
  IAutoMovieDrawingCellSection,
  IAutoMovieDrawingConnectorPlace,
  IAutoMovieDrawingDesignIndex,
  IAutoMovieDrawingDimension,
  IAutoMovieDrawingDimensionSpec,
  IAutoMovieDrawingEdge,
  IAutoMovieDrawingExtent,
  IAutoMovieDrawingFeature,
  IAutoMovieDrawingFeatureResolution,
  IAutoMovieDrawingFrame,
  IAutoMovieDrawingGap,
  IAutoMovieDrawingLine,
  IAutoMovieDrawingOpeningMark,
  IAutoMovieDrawingOpeningPlace,
  IAutoMovieDrawingPoint,
  IAutoMovieDrawingRange,
  IAutoMovieDrawingRegion,
  IAutoMovieDrawingSchedule,
  IAutoMovieDrawingScheduleBox,
  IAutoMovieDrawingSchedulePlace,
  IAutoMovieDrawingScheduleRow,
  IAutoMovieDrawingToSvg,
  IAutoMovieDrawingTriangle,
  IAutoMovieDrawingView,
  IAutoMovieHalfSpacePlane,
  IAutoMovieMeasureQuantities,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieOpeningArc,
  IAutoMovieOpeningExtent,
  IAutoMovieOpeningFillExtent,
  IAutoMovieOpeningNominalExtent,
  IAutoMovieOpeningProfile,
  IAutoMoviePlanarPoint,
  IAutoMovieQuantityContributor,
  IAutoMovieQuantityFinding,
  IAutoMovieQuantityReport,
  IAutoMovieSectionDrawingSpaces,
  IAutoMovieSubjectBox,
  IAutoMovieValidation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineArchitecture } from "../architecture/AutoMovieEngineArchitecture";
import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";
import { AutoMovieEnginePlanarGeometry } from "../architecture/AutoMovieEnginePlanarGeometry";
import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEnginePlanarArea } from "../geometry/AutoMovieEnginePlanarArea";
import { AutoMovieEnginePlanarRegion } from "../geometry/AutoMovieEnginePlanarRegion";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineSpace } from "../space/AutoMovieEngineSpace";
import { AutoMovieEngineCanonicalJson } from "../text/AutoMovieEngineCanonicalJson";
import { AutoMovieEngineDrawingArcStep } from "./AutoMovieEngineDrawingArcStep";
import { AutoMovieEngineDrawingCellBound } from "./AutoMovieEngineDrawingCellBound";
import { AutoMovieEngineDrawingDecimals } from "./AutoMovieEngineDrawingDecimals";
import { AutoMovieEngineDrawingEpsilon } from "./AutoMovieEngineDrawingEpsilon";
import { AutoMovieEngineDrawingRoles } from "./AutoMovieEngineDrawingRoles";
import { AutoMovieEngineDrawingScheduleMaxMembers } from "./AutoMovieEngineDrawingScheduleMaxMembers";
import { AutoMovieEngineDrawingSvgMargin } from "./AutoMovieEngineDrawingSvgMargin";
import { AutoMovieEngineOpeningBulgeEpsilon } from "./AutoMovieEngineOpeningBulgeEpsilon";
import { AutoMovieEngineQuantityCellUnionApproximation } from "./AutoMovieEngineQuantityCellUnionApproximation";
import { AutoMovieEngineQuantityMaxContributors } from "./AutoMovieEngineQuantityMaxContributors";
import { AutoMovieEngineQuantitySubjects } from "./AutoMovieEngineQuantitySubjects";

/*
 * Distance in metres within which a corner counts as on or inside a plane.
 */
const ON_PLANE_TOLERANCE: number = 1e-6;

/*
 * Determinant below which three plane normals do not meet in one corner.
 */
const SINGULAR_DETERMINANT: number = 1e-9;

/*
 * How far a plane normal's off-axis components may reach and still face one
 * axis: float noise in a hand-written or transformed unit normal, far below
 * anything a reader would call a chamfer.
 */
const PLANE_AXIS_EPSILON: number = 1e-9;

/*
 * The three world axes, in the order a box's components are stated.
 */
const AXES: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];

/*
 * Statements every drawing carries about derivations it never performs.
 */
const FIXED_GAPS: readonly IAutoMovieDrawingGap[] = [
  {
    subject: "hidden-line-removal",
    status: "unsupported",
    reason:
      "linework is classified by its relation to the cut plane and the view depth, not by what occludes it, so an element behind another is drafted as though it were visible",
    remedy:
      "read the depth classification as drafting semantics rather than visibility, or render the view and read occlusion from the semantic mask",
  },
  {
    subject: "material-build-up",
    status: "unsupported",
    reason:
      "a region's finish is the surface material bound to the elements realizing its boundaries; a material assembly is a separate record from the built environment, this derivation is handed only the environment, and nothing here hatches a layer order, a thickness or a coursing pattern even when one is authored",
    remedy:
      "extend the derivation to accept the work's material assemblies, then hatch each cut boundary by its own layers",
  },
  {
    subject: "service-network",
    status: "unsupported",
    reason:
      "a service network is a separate record from the built environment, this derivation is handed only the environment, and nothing here draws a segment, a port or a penetration even when one is authored, so a services view is a kind-filtered projection of ordinary elements rather than a network-aware one",
    remedy:
      "extend the derivation to accept the work's service networks, then draw their segments, ports and penetrations as their own linework",
  },
];

/*
 * The unit each subject is measured in; the mapped type covers every subject.
 */
const UNITS: { [subject in AutoMovieQuantitySubject]: AutoMovieQuantityUnit } =
  {
    "space-floor-area": "m2",
    "space-volume": "m3",
    "opening-area": "m2",
    "connector-length": "m",
    "element-count": "count",
    "opening-count": "count",
    "model-occurrence-count": "count",
  };

/*
 * Statements every report carries about take-offs it never performs.
 */
const MEASURE_AUTO_MOVIE_QUANTITIES_FIXED_GAPS: readonly IAutoMovieDrawingGap[] = [
  {
    subject: "material-quantity",
    status: "unsupported",
    reason:
      "a material assembly is a separate record from the built environment and this measurement is handed only the environment, so no layer thickness or application area is in reach and no volume or mass of any material can be taken off",
    remedy:
      "extend the measurement to accept the work's material assemblies; a surface material alone cannot produce a take-off",
  },
  {
    subject: "pattern-cut-waste",
    status: "unsupported",
    reason:
      "cut waste is a property of a module layout over a bounded area, and a surface pattern is a separate record this measurement is not handed",
    remedy:
      "extend the measurement to accept the work's surface patterns, then count the offcuts each bounded area produces",
  },
  {
    subject: "opening-deduction",
    status: "unsupported",
    reason:
      "an opening's own area is measured, but nothing deducts it from the boundary or finish it is cut through, because no boundary or finish area is measured yet",
    remedy:
      "measure boundary and finish areas, then subtract the openings each one hosts",
  },
  {
    subject: "developed-surface-area",
    status: "unsupported",
    reason:
      "floor areas are plan footprint areas; the developed area of a sloped, ramped or relief patch is larger and was not computed",
    remedy:
      "integrate the surface's own height rule over its footprint once a developed-area measure exists",
  },
  {
    subject: "surface-identity",
    status: "unsupported",
    reason:
      "a support patch is attributed to its logical space, not to itself: the design binds a surface to a space without a work-unique id for the binding, so two patches of one space cannot be told apart in a take-off",
    remedy:
      "give the space-to-surface binding its own stable id, then attribute floor area per patch",
  },
];

/*
 * The three local axes an axis feature can name.
 */
const AXIS_INDICES: readonly number[] = [0, 1, 2];

/*
 * `10 ^ AutoMovieEngineDrawingDecimals`, the grid's steps per metre.
 */
const FACTOR: number = 10 ** AutoMovieEngineDrawingDecimals;

/** Package-owned drawing and quantity operations. */
export namespace AutoMovieEngineDrawing {
  /**
   * Place one boundary-local point in world space.
   *
   * The face's frame is a full rigid placement, so a wall out of plumb or a
   * sloping soffit resolves exactly here rather than being flattened to a
   * heading. `depth` walks along the face's local +Z axis, the authored outward
   * normal, which is how the two faces of a separation of stated thickness are
   * reached: the boundary shell places its caps at depth 0 and at the face
   * thickness. Validation does not check that +Z really points out of the
   * space.
   *
   * The result is `origin + rotation * (x, y, depth)` in world metres: `point`
   * lies in the face's local XY plane and a negative `depth` moves along local
   * -Z. `face.rotation` is used as given and must be a unit quaternion, which
   * `validateBuiltEnvironment` requires; a non-unit one would scale the
   * offset.
   *
   * @param face Boundary face whose rigid frame places the point.
   * @param point Point in the face's planar outline frame, in metres.
   * @param depth Offset along the face's local +Z axis in metres, default 0.
   * @returns World position in metres.
   */
  export function autoMovieBoundaryFacePoint(
    face: IAutoMovieBoundaryFace,
    point: IAutoMoviePlanarPoint,
    depth: number = 0,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      face.origin,
      AutoMovieEngineQuaternion.rotateVector(face.rotation, {
        x: point.x,
        y: point.y,
        z: depth,
      }),
    );
  }
  /**
   * The closed solid one boundary's declared face stands for, as world
   * triangles.
   *
   * A separation is a slab, not a sheet: the face outline swept along its own
   * outward normal by its stated thickness. Both caps are triangulated so the
   * solid is closed, because a plan cut through an open shell would draw only
   * the two ends of a wall, and an elevation of an open shell would draft both
   * rings where one silhouette belongs.
   *
   * The outline may be concave, so the caps are ear-clipped by
   * {@link triangulatePolygon} rather than fanned from one corner, which would
   * put triangles outside an L-shaped soffit. Every triangle is wound outward,
   * which the silhouette pass reads as facing. The face must be the validated
   * record: an outline that is not a simple polygon of at least three corners
   * makes the triangulation throw.
   *
   * @param face Boundary face giving the rigid frame, outline and thickness.
   * @returns `2n` side triangles and `2(n - 2)` cap triangles for an `n`-corner
   *   outline, in world metres.
   */
  export function autoMovieBoundaryShellTriangles(
    face: IAutoMovieBoundaryFace,
  ): IAutoMovieDrawingTriangle[] {
    const outline: readonly IAutoMoviePlanarPoint[] =
      AutoMovieEnginePlanarArea.measureDoubled(face.outline) < 0
        ? [...face.outline].reverse()
        : face.outline;
    const near: IAutoMovieVector3[] = outline.map(
      (point: IAutoMoviePlanarPoint): IAutoMovieVector3 =>
        autoMovieBoundaryFacePoint(face, point, 0),
    );
    const far: IAutoMovieVector3[] = outline.map(
      (point: IAutoMoviePlanarPoint): IAutoMovieVector3 =>
        autoMovieBoundaryFacePoint(face, point, face.thickness),
    );
    const triangles: IAutoMovieDrawingTriangle[] = [];
    for (let index: number = 0; index < outline.length; ++index) {
      const next: number = (index + 1) % outline.length;
      triangles.push(
        { a: near[index]!, b: near[next]!, c: far[next]! },
        { a: near[index]!, b: far[next]!, c: far[index]! },
      );
    }
    for (const [first, second, third] of triangulateAutoMoviePolygon(outline)) {
      triangles.push({ a: far[first]!, b: far[second]!, c: far[third]! });
      triangles.push({ a: near[third]!, b: near[second]!, c: near[first]! });
    }
    return triangles;
  }
  /**
   * Cross-section of one convex cell on the cut plane, as an unrounded page
   * polygon.
   *
   * Each world half-space `normal . p <= offset` becomes the page half-plane `a
   * x
   *
   * - B y <= c`through the frame's origin, right and up axes, and the section is
   *   what survives clipping a square of half-extent
   *   {@link AutoMovieEngineDrawingCellBound} by all of them. The square is what
   *   makes an unbounded cell detectable: a result that still reaches it was
   *   never closed by the design, so`bounded`is`false` and the caller reports a
   *   gap instead of printing the square as a room.
   *
   * An empty `polygon` with `bounded: true` means the plane misses the cell. A
   * half-space parallel to the page keeps or removes the whole section by which
   * side of it the plane lies on.
   *
   * @param frame Orthonormal page basis of the view.
   * @param planes The cell's half-spaces; normals need not be unit length.
   * @returns The section's page corners in metres, counter-clockwise, and
   *   whether the cell closed it.
   */
  export function autoMovieDrawingCellSection(
    frame: IAutoMovieDrawingFrame,
    planes: readonly IAutoMovieHalfSpacePlane[],
  ): IAutoMovieDrawingCellSection.IResult {
    let polygon: IAutoMovieDrawingPoint[] = [
      {
        x: -AutoMovieEngineDrawingCellBound,
        y: -AutoMovieEngineDrawingCellBound,
      },
      {
        x: AutoMovieEngineDrawingCellBound,
        y: -AutoMovieEngineDrawingCellBound,
      },
      { x: AutoMovieEngineDrawingCellBound, y: AutoMovieEngineDrawingCellBound },
      {
        x: -AutoMovieEngineDrawingCellBound,
        y: AutoMovieEngineDrawingCellBound,
      },
    ];
    for (const plane of planes) {
      const a: number = AutoMovieEngineVector3.dot(plane.normal, frame.right);
      const b: number = AutoMovieEngineVector3.dot(plane.normal, frame.up);
      const c: number =
        plane.offset - AutoMovieEngineVector3.dot(plane.normal, frame.origin);
      if (
        Math.abs(a) <= AutoMovieEngineDrawingEpsilon &&
        Math.abs(b) <= AutoMovieEngineDrawingEpsilon
      ) {
        // The plane is parallel to the page: it either contains the whole
        // cross-section or removes all of it, and there is no line to clip on.
        if (c < -AutoMovieEngineDrawingEpsilon)
          return { polygon: [], bounded: true };
        continue;
      }
      polygon = clipHalfPlane(polygon, a, b, c);
      if (polygon.length === 0) return { polygon: [], bounded: true };
    }
    const bounded: boolean = polygon.every(
      (point: IAutoMovieDrawingPoint): boolean =>
        Math.abs(point.x) < AutoMovieEngineDrawingCellBound - AutoMovieEngineDrawingEpsilon &&
        Math.abs(point.y) < AutoMovieEngineDrawingCellBound - AutoMovieEngineDrawingEpsilon,
    );
    return { polygon, bounded };
  }
  /**
   * Volume of one bounded convex cell in cubic metres, from its own
   * half-spaces, or `null` when the cell is unbounded or degenerate.
   *
   * Every triple of planes is solved for its corner, corners outside any other
   * half-space are discarded, and the survivors are the cell's vertices. Each
   * face is then the hull of the vertices lying on one plane, and the volume is
   * the sum of the cones from the vertices' mean, an interior point of the
   * convex cell, to those faces.
   *
   * `null` covers fewer than four vertices and a face set whose area-weighted
   * normals do not cancel, which is how a cell open on one side is caught even
   * when it has enough corners: a column bounded on four sides and open at the
   * top would otherwise report zero, and a wedge with two capping planes would
   * report a wrong number. Planes repeated exactly or as a scaled copy are
   * counted once, so a repeated half-space adds no second cone.
   *
   * @param planes The cell's half-spaces `normal . p <= offset`; normals must
   *   be non-zero, which validation enforces, and need not be unit length.
   * @returns The cell's volume in cubic metres, or `null`.
   */
  export function autoMovieDrawingCellVolume(
    planes: readonly IAutoMovieHalfSpacePlane[],
  ): number | null {
    // Normalized so a plane's offset is a true distance, and deduplicated
    // because a repeated half-space would stand a second cone on a face that
    // exists once and inflate the solid by that whole face.
    const unique: Map<string, IUnitPlane> = new Map();
    for (const plane of planes) {
      const unit: IUnitPlane = {
        normal: AutoMovieEngineVector3.normalize(plane.normal),
        offset: plane.offset / AutoMovieEngineVector3.length(plane.normal),
      };
      unique.set(
        [unit.normal.x, unit.normal.y, unit.normal.z, unit.offset]
          .map(roundAutoMovieDrawingScalar)
          .join(","),
        unit,
      );
    }
    const scaled: IUnitPlane[] = [...unique.values()];
    const vertices: IAutoMovieVector3[] = [];
    const seen: Set<string> = new Set();
    for (let i: number = 0; i < scaled.length; ++i)
      for (let j: number = i + 1; j < scaled.length; ++j)
        for (let k: number = j + 1; k < scaled.length; ++k) {
          const corner: IAutoMovieVector3 | null = intersectPlanes(
            scaled[i]!,
            scaled[j]!,
            scaled[k]!,
          );
          if (corner === null) continue;
          if (
            scaled.some(
              (plane: IUnitPlane): boolean =>
                AutoMovieEngineVector3.dot(plane.normal, corner) - plane.offset >
                ON_PLANE_TOLERANCE,
            )
          )
            continue;
          const id: string = `${roundAutoMovieDrawingScalar(corner.x)},${roundAutoMovieDrawingScalar(corner.y)},${roundAutoMovieDrawingScalar(corner.z)}`;
          if (seen.has(id)) continue;
          seen.add(id);
          vertices.push(corner);
        }
    if (vertices.length < 4) return null;
    const center: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      vertices.reduce(
        (sum: IAutoMovieVector3, vertex: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(sum, vertex),
        AutoMovieEngineVector3.create(),
      ),
      1 / vertices.length,
    );
    let volume: number = 0;
    // The vector area of a closed surface is zero. An unbounded cell has faces
    // where it was cut and none where it runs off, so its vector area cannot
    // cancel, which catches the open cells a vertex count cannot.
    let closure: IAutoMovieVector3 = AutoMovieEngineVector3.create();
    let facing: number = 0;
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    for (const plane of scaled) {
      const basis: IDrawingCellVolumeBasis = faceBasis(plane.normal);
      const flattened: IAutoMovieVector3[] = vertices
        .filter(
          (vertex: IAutoMovieVector3): boolean =>
            Math.abs(
              AutoMovieEngineVector3.dot(plane.normal, vertex) - plane.offset,
            ) <= ON_PLANE_TOLERANCE,
        )
        .map(
          (vertex: IAutoMovieVector3): IAutoMovieVector3 => ({
            x: AutoMovieEngineVector3.dot(vertex, basis.right),
            y: 0,
            z: AutoMovieEngineVector3.dot(vertex, basis.up),
          }),
        );
      // A redundant plane touching the solid at one vertex or along one edge
      // bounds no face, and neither does a plane whose vertices are collinear;
      // the hull collapses in both cases and the cone contributes nothing.
      const hull: IAutoMovieVector3[] = hullOf(flattened);
      if (hull.length < 3) continue;
      let doubled: number = 0;
      for (let index: number = 0; index < hull.length; ++index) {
        const current: IAutoMovieVector3 = hull[index]!;
        const next: IAutoMovieVector3 = hull[(index + 1) % hull.length]!;
        doubled += current.x * next.z - next.x * current.z;
      }
      const area: number = Math.abs(doubled) / 2;
      const height: number = Math.abs(
        AutoMovieEngineVector3.dot(plane.normal, center) - plane.offset,
      );
      volume += (area * height) / 3;
      closure = AutoMovieEngineVector3.add(
        closure,
        AutoMovieEngineVector3.scale(plane.normal, area),
      );
      facing += area;
    }
    if (AutoMovieEngineVector3.length(closure) > facing * ON_PLANE_TOLERANCE)
      return null;
    return volume;
  }
  /**
   * Where the cut plane passes through a triangle soup, as world segments.
   *
   * One segment per triangle with a corner strictly on each side of the plane,
   * beyond {@link AutoMovieEngineDrawingEpsilon}. A triangle lying in the plane,
   * or only touching it, contributes nothing: a face tangent to the cut is not
   * a section, and emitting its edges would draw every interior diagonal of a
   * slab whose top sits at the cut height.
   *
   * Segments are neither joined into loops nor deduplicated; the drafter rounds
   * and deduplicates them with the rest of the linework.
   *
   * @param frame Page basis whose origin and normal define the cut plane.
   * @param triangles World triangles of one drawable.
   * @returns One world segment per straddling triangle, in input order.
   */
  export function autoMovieDrawingCutEdges(
    frame: IAutoMovieDrawingFrame,
    triangles: readonly IAutoMovieDrawingTriangle[],
  ): IAutoMovieDrawingEdge[] {
    const edges: IAutoMovieDrawingEdge[] = [];
    for (const triangle of triangles) {
      const corners: IAutoMovieVector3[] = [triangle.a, triangle.b, triangle.c];
      const distances: number[] = corners.map(
        (corner: IAutoMovieVector3): number =>
          autoMovieDrawingPlaneDistance(frame, corner),
      );
      const above: boolean = distances.some(
        (value: number): boolean => value > AutoMovieEngineDrawingEpsilon,
      );
      const below: boolean = distances.some(
        (value: number): boolean => value < -AutoMovieEngineDrawingEpsilon,
      );
      if (!above || !below) continue;
      const hits: IAutoMovieVector3[] = [];
      for (let index: number = 0; index < 3; ++index) {
        const next: number = (index + 1) % 3;
        const da: number = distances[index]!;
        const db: number = distances[next]!;
        if (Math.abs(da) <= AutoMovieEngineDrawingEpsilon) {
          hits.push(corners[index]!);
          continue;
        }
        if (da * db < 0)
          hits.push(
            AutoMovieEngineVector3.prepareLerp(
              corners[index]!,
              corners[next]!,
            )(da / (da - db)),
          );
      }
      edges.push({ from: hits[0]!, to: hits[1]! });
    }
    return edges;
  }
  /**
   * World triangles of an element's model, or of a chosen subset of its parts.
   *
   * Each part's model-frame tessellation comes from the index's memo and is
   * placed by the element's world matrix, so the result stands where the staged
   * scene puts the element. The caller resolves `model` from the element first,
   * because a missing model is a gap only the caller can word.
   *
   * @param design Index of the design the element belongs to.
   * @param element Element whose world matrix places the model.
   * @param model The element's environment-owned model.
   * @param parts Parts to include; every part of the model when omitted.
   * @returns New world triangles in metres, part by part in the given order.
   */
  export function autoMovieDrawingElementTriangles(
    design: IAutoMovieDrawingDesignIndex,
    element: IAutoMovieBuiltElement,
    model: IAutoMovieModel,
    parts: readonly IAutoMovieModelPart[] = model.parts,
  ): IAutoMovieDrawingTriangle[] {
    return transformAutoMovieDrawingTriangles(
      design.matrices[
        design.elements.findIndex(
          (candidate: IAutoMovieBuiltElement): boolean =>
            candidate.id === element.id,
        )
      ]!,
      parts.flatMap(
        (part: IAutoMovieModelPart): readonly IAutoMovieDrawingTriangle[] =>
          design.partTriangles(model, part),
      ),
    );
  }
  /**
   * The page box that holds everything a sheet puts on paper, or `null` when
   * nothing is placed.
   *
   * Line ends, region and opening outline corners, resolved dimension ends and
   * resolved note anchors all count. Dimensions and notes are why this is not
   * the box around the linework: a dimension string is drawn beside the plan
   * and a note is led out past what it describes, and the serializer sizes the
   * page from this box, so anything outside it would fall outside the viewBox.
   * A note contributes its anchor, not its glyphs, which the derivation cannot
   * measure without font metrics and declares as a gap; a stale target has no
   * place on the page and contributes nothing.
   *
   * @param drawing The drawing's placed content.
   * @returns The page box in metres, or `null`.
   */
  export function autoMovieDrawingExtent(
    drawing: Pick<
      IAutoMovieDrawing,
      "lines" | "regions" | "openings" | "dimensions" | "annotations"
    >,
  ): IAutoMovieDrawingExtent | null {
    let minX: number = Number.POSITIVE_INFINITY;
    let minY: number = Number.POSITIVE_INFINITY;
    let maxX: number = Number.NEGATIVE_INFINITY;
    let maxY: number = Number.NEGATIVE_INFINITY;
    for (const point of placedPoints(drawing)) {
      if (point.x < minX) minX = point.x;
      if (point.y < minY) minY = point.y;
      if (point.x > maxX) maxX = point.x;
      if (point.y > maxY) maxY = point.y;
    }
    if (minX > maxX) return null;
    return { min: { x: minX, y: minY }, max: { x: maxX, y: maxY } };
  }
  /**
   * Validate one view's placement and resolve its orthonormal page basis.
   *
   * One rule serves every projection: the plane normal points back at the
   * viewer (`-direction`, normalized), the page right axis is `up x normal`,
   * and the page up axis is re-orthogonalized as `normal x right`, so an author
   * may write a nearby cardinal direction instead of an exact in-plane vector.
   * The origin is the view's own origin and is where the cut plane passes.
   *
   * A reflected ceiling plan negates the page right axis, and that single
   * negation is the whole reflection: a coffer then lands on the same page
   * point as the column under it does in the floor plan, so the two sheets
   * overlay.
   *
   * Throws an `Error` naming the view for a zero direction or up, an up
   * parallel to the direction, a non-finite origin, a scale that is not a
   * finite positive number, and a `depth` or `overhead` that is neither `null`
   * nor a finite non-negative number.
   *
   * @param view The authored view.
   * @returns The page basis with unit `right`, `up` and `normal` axes.
   */
  export function autoMovieDrawingFrame(
    view: IAutoMovieDrawingView,
  ): IAutoMovieDrawingFrame {
    if (
      AutoMovieEngineVector3.length(view.direction) <=
      AutoMovieEngineDrawingEpsilon
    )
      throw new Error(`drawing view "${view.id}" direction must be non-zero`);
    if (AutoMovieEngineVector3.length(view.up) <= AutoMovieEngineDrawingEpsilon)
      throw new Error(`drawing view "${view.id}" up must be non-zero`);
    if (view.scale <= 0)
      throw new Error(
        `drawing view "${view.id}" scale must be > 0, but was ${view.scale}`,
      );
    requireOptionalDepth(view.depth, `drawing view "${view.id}" depth`);
    requireOptionalDepth(view.overhead, `drawing view "${view.id}" overhead`);

    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.scale(view.direction, -1),
    );
    const raw: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      view.up,
      normal,
    );
    if (AutoMovieEngineVector3.length(raw) <= AutoMovieEngineDrawingEpsilon)
      throw new Error(
        `drawing view "${view.id}" up must not be parallel to its direction`,
      );
    const right: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(raw);
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.cross(normal, right);
    return {
      origin: view.origin,
      right:
        view.projection === "reflected-ceiling-plan"
          ? AutoMovieEngineVector3.scale(right, -1)
          : right,
      up,
      normal,
    };
  }
  /**
   * Whether a projection cuts: removes the material on the viewer's side of its
   * plane and drafts what the plane passes through.
   *
   * Every projection except `elevation` cuts, so a plan, a reflected ceiling
   * plan and a section all draw cut linework and room regions, while an
   * elevation only projects. A new projection added to the closed union is a
   * cutting one unless this rule is changed with it.
   *
   * @param projection The view's projection.
   * @returns `true` for every projection other than `elevation`.
   */
  export function autoMovieDrawingHasCut(projection: AutoMovieDrawingProjection): boolean {
    return projection !== "elevation";
  }
  /**
   * The logical spaces a view draws, descendants included, or `null` for all.
   *
   * An empty `view.spaces` filter means every space. Otherwise the named spaces
   * and every space below them in the space hierarchy are included, because a
   * view filtered to a storey means the rooms in it, and a filter that stopped
   * at the named record would draw an empty sheet for every building that
   * partitions its floors. A named space the design does not declare stays in
   * the set and selects nothing; the caller reports it as a gap.
   *
   * @param environment The validated design, whose space parents resolve and
   *   are acyclic.
   * @param view The view whose space filter applies.
   * @returns The included space ids, or `null` when the view does not filter.
   */
  export function autoMovieDrawingIncludedSpaces(
    environment: IAutoMovieBuiltEnvironment,
    view: IAutoMovieDrawingView,
  ): Set<string> | null {
    if (view.spaces.length === 0) return null;
    const children: Map<string, string[]> = new Map();
    for (const space of environment.spaces) {
      if (space.parent === null) continue;
      const siblings: string[] | undefined = children.get(space.parent);
      if (siblings === undefined) children.set(space.parent, [space.id]);
      else siblings.push(space.id);
    }
    const included: Set<string> = new Set(view.spaces);
    const queue: string[] = [...included];
    for (let index: number = 0; index < queue.length; ++index)
      for (const child of children.get(queue[index]!) ?? [])
        if (!included.has(child)) {
          included.add(child);
          queue.push(child);
        }
    return included;
  }
  /**
   * One opening as a drawing can state it, and what that statement rests on.
   *
   * The size and basis come from {@link openingNominalExtent}, the rule the
   * schedule also reads: an opening with its own void is marked with `basis:
   * "profile"`, its hull size, and its drafted outline placed on the host
   * boundary's face and projected onto the page on the grid; one sized by its
   * filling element is `basis: "fill"` with an empty outline, because the
   * leaf's extent is not the hole's shape; one with neither is `basis: "none"`
   * with `null` sizes. Validation guarantees a profiled opening's host boundary
   * has a face, which the outline placement relies on.
   *
   * @param design Index of the validated design.
   * @param frame The view's page basis.
   * @param opening Opening to mark.
   * @returns The opening's mark, carrying its identity, basis, outline and
   *   size.
   */
  export function autoMovieDrawingOpeningMark(
    design: IAutoMovieDrawingDesignIndex,
    frame: IAutoMovieDrawingFrame,
    opening: IAutoMovieBuiltOpening,
  ): IAutoMovieDrawingOpeningMark {
    const identity: Pick<
      IAutoMovieDrawingOpeningMark,
      "opening" | "boundary" | "kind" | "fill"
    > = {
      opening: opening.id,
      boundary: opening.boundary,
      kind: opening.kind,
      fill: opening.fill,
    };
    const extent: IDrawingOpeningMarkExtent | null = autoMovieOpeningNominalExtent(
      design,
      opening,
    );
    if (extent === null)
      return {
        ...identity,
        basis: "none",
        polygon: [],
        width: null,
        height: null,
      };
    if (extent.basis === "fill")
      return {
        ...identity,
        basis: "fill",
        polygon: [],
        width: extent.width,
        height: extent.height,
      };
    const boundary: IAutoMovieBuiltBoundary = boundaryOf(
      design,
      opening.boundary,
    )!;
    return {
      ...identity,
      basis: "profile",
      polygon: autoMovieOpeningOutlinePoints(opening.profile!).map(
        (point: IAutoMoviePlanarPoint): IAutoMovieDrawingPoint =>
          roundAutoMovieDrawingPoint(
            projectAutoMovieDrawingPoint(
              frame,
              autoMovieBoundaryFacePoint(boundary.face!, point),
            ),
          ),
      ),
      width: extent.width,
      height: extent.height,
    };
  }
  /**
   * Triangles of one model part in the model's frame, with the part's own
   * transform applied.
   *
   * A primitive is tessellated by the engine's own kernel, so the drawing and
   * the renderer read one description of a box. An imported mesh is taken as
   * written, indexed or not, and its winding is kept because the silhouette
   * pass reads it. Bicubic recipes use the same canonical engine realization as
   * display, including finite partial output; processing qualification is not a
   * drawing gate.
   *
   * Throws an `Error` naming the model and part when the position array is not
   * whole `x, y, z` triples, the index array is not whole triangles, or an
   * index is not an integer naming one of the vertices: drawing whatever prefix
   * happens to divide evenly would hide an authoring defect behind a plausible
   * outline.
   *
   * @param model Model owning the part; used for its id in failures.
   * @param part Part whose geometry and transform are read.
   * @returns The part's triangles in model-frame metres.
   */
  export function autoMovieDrawingPartTriangles(
    model: IAutoMovieModel,
    part: IAutoMovieModelPart,
  ): IAutoMovieDrawingTriangle[] {
    const source: IAutoMovieMesh = AutoMovieEngineGeometry.realizeGeometry(
      part.geometry,
    ).mesh;
    const positions: readonly number[] = source.positions;
    if (positions.length % 3 !== 0)
      throw new Error(
        `model "${model.id}" part "${part.id}" has ${positions.length} position scalars, which is not a multiple of 3`,
      );
    const vertexCount: number = positions.length / 3;
    const indices: readonly number[] =
      source.indices ??
      Array.from(
        { length: vertexCount },
        (_: unknown, index: number): number => index,
      );
    if (indices.length % 3 !== 0)
      throw new Error(
        `model "${model.id}" part "${part.id}" has ${indices.length} indices, which is not a multiple of 3`,
      );
    function corner(index: number): IAutoMovieVector3 {
      if (index < 0 || index >= vertexCount)
        throw new Error(
          `model "${model.id}" part "${part.id}" index ${index} is outside its ${vertexCount} vertices`,
        );
      return {
        x: positions[index * 3]!,
        y: positions[index * 3 + 1]!,
        z: positions[index * 3 + 2]!,
      };
    }
    const matrix: number[] | null =
      part.transform === null
        ? null
        : AutoMovieEngineMatrix4.compose(
            part.transform.translation,
            part.transform.rotation,
            part.transform.scale,
          );
    function place(point: IAutoMovieVector3): IAutoMovieVector3 {
      return matrix === null
        ? point
        : AutoMovieEngineMatrix4.transformPoint(matrix, point);
    }
    const triangles: IAutoMovieDrawingTriangle[] = [];
    for (let index: number = 0; index < indices.length; index += 3)
      triangles.push({
        a: place(corner(indices[index]!)),
        b: place(corner(indices[index + 1]!)),
        c: place(corner(indices[index + 2]!)),
      });
    return triangles;
  }
  /**
   * Signed distance in metres from a view's cut plane to a world point.
   *
   * The cut plane passes through the frame's origin with the frame's unit
   * normal, which points back at the viewer, so a positive distance is on the
   * viewer's side, the side a cut removes, and a negative one lies beyond the
   * plane.
   *
   * @param frame Page basis whose origin and unit normal define the plane.
   * @param point World point in metres.
   * @returns `(point - origin) . normal`, in metres.
   */
  export function autoMovieDrawingPlaneDistance(
    frame: IAutoMovieDrawingFrame,
    point: IAutoMovieVector3,
  ): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, frame.origin),
      frame.normal,
    );
  }
  /**
   * Unsigned area of a simple page polygon, in square metres.
   *
   * The polygon is an implicitly closed ring, so the result does not depend on
   * its winding. Fewer than three corners enclose nothing and yield `0`. A
   * self-crossing ring yields the net of its lobes, so callers pass simple
   * polygons, such as the convex cell sections the drafter produces.
   *
   * @param polygon Page corners in metres.
   * @returns The enclosed area in square metres.
   */
  export function autoMovieDrawingPolygonArea(
    polygon: readonly IAutoMovieDrawingPoint[],
  ): number {
    return Math.abs(AutoMovieEnginePlanarArea.measureDoubled(polygon)) / 2;
  }
  /**
   * The lowest and highest of a run of numbers, folded in one pass.
   *
   * `Math.min(...values)` passes one argument per element and overflows the
   * call stack past roughly a hundred thousand values, which an ordinary
   * imported mesh exceeds, so every extreme the drawing and schedule
   * derivations take is folded here instead. Any iterable is accepted, so a
   * caller can stream values without building an array.
   *
   * An empty run yields the identities `{ min: +Infinity, max: -Infinity }`, so
   * a caller that forgot to check for emptiness sees an inverted range rather
   * than a thrown `undefined`. `NaN` values are skipped by the comparisons.
   *
   * @param values Numbers to fold.
   * @returns The smallest and largest value seen.
   */
  export function autoMovieDrawingRange(
    values: Iterable<number>,
  ): IAutoMovieDrawingRange.IResult {
    let min: number = Number.POSITIVE_INFINITY;
    let max: number = Number.NEGATIVE_INFINITY;
    for (const value of values) {
      if (value < min) min = value;
      if (value > max) max = value;
    }
    return { min, max };
  }
  /**
   * Silhouette of a triangle soup under the view's orthographic direction.
   *
   * An edge is drawn when the faces meeting along it disagree about facing the
   * viewer, or when only one face owns it. A face's facing is the sign of its
   * winding normal against the frame normal, and an edge-on face counts as
   * facing away, which is what makes a plan of an upright box its four top
   * edges: the top faces the viewer, the walls are edge-on, and the
   * disagreement along each top edge is the outline. Degenerate triangles are
   * skipped.
   *
   * Corners are welded on the rounded output grid before edges are keyed, so
   * two triangles meeting at one corner are recognised as meeting there even
   * when the arithmetic that produced it differed in a last bit. Two corners
   * closer than the grid but on opposite sides of a rounding boundary are not
   * welded.
   *
   * @param frame Page basis whose normal points back at the viewer.
   * @param triangles World triangles of one drawable, in their source winding.
   * @returns One world edge per silhouette or border edge, in first-seen order.
   */
  export function autoMovieDrawingSilhouetteEdges(
    frame: IAutoMovieDrawingFrame,
    triangles: readonly IAutoMovieDrawingTriangle[],
  ): IAutoMovieDrawingEdge[] {
    function key(point: IAutoMovieVector3): string {
      return `${roundAutoMovieDrawingScalar(point.x)},${roundAutoMovieDrawingScalar(point.y)},${roundAutoMovieDrawingScalar(point.z)}`;
    }
    const owners: Map<string, IEdgeOwners> = new Map();
    for (const triangle of triangles) {
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(triangle.b, triangle.a),
        AutoMovieEngineVector3.subtract(triangle.c, triangle.a),
      );
      if (AutoMovieEngineVector3.length(normal) <= AutoMovieEngineDrawingEpsilon)
        continue;
      const front: boolean = AutoMovieEngineVector3.dot(normal, frame.normal) > 0;
      const corners: IAutoMovieVector3[] = [triangle.a, triangle.b, triangle.c];
      const keys: string[] = corners.map(key);
      for (let index: number = 0; index < 3; ++index) {
        const left: string = keys[index]!;
        const right: string = keys[(index + 1) % 3]!;
        if (left === right) continue;
        const id: string = left < right
          ? `${left}|${right}`
          : `${right}|${left}`;
        let current: IEdgeOwners | undefined = owners.get(id);
        if (current === undefined) {
          current = {
            edge: { from: corners[index]!, to: corners[(index + 1) % 3]! },
            front: 0,
            back: 0,
          };
          owners.set(id, current);
        }
        if (front) ++current.front;
        else ++current.back;
      }
    }
    const edges: IAutoMovieDrawingEdge[] = [];
    for (const entry of owners.values())
      if (entry.front + entry.back === 1 || (entry.front > 0 && entry.back > 0))
        edges.push(entry.edge);
    return edges;
  }
  /**
   * The world box a space's own declared volume fills, on the drawing grid, or
   * `null` when it declares none this can state exactly.
   *
   * A shell states its vertices, so its box is their bounds. Cells state
   * half-spaces, and a box follows from them only where every plane faces one
   * axis and every axis is closed on both sides; the space's box is then the
   * union of its cells' boxes. A chamfered cell, a cell left open on one side
   * and a space with neither cells nor shell yield `null` rather than an
   * approximation, because a room schedule that printed a made-up extent would
   * be read as a measurement.
   *
   * @param space The validated space.
   * @returns The declared box in world metres, or `null`.
   */
  export function autoMovieDrawingSpaceBox(
    space: IAutoMovieBuiltSpace,
  ): IAutoMovieDrawingScheduleBox | null {
    if (space.shell !== undefined) return boxOf(space.shell.vertices);
    if (space.cells.length === 0) return null;
    const corners: IAutoMovieVector3[] = [];
    for (const cell of space.cells) {
      const box: IAutoMovieDrawingScheduleBox | null = axisAlignedCellBox(
        cell.planes,
      );
      if (box === null) return null;
      corners.push(box.min, box.max);
    }
    return boxOf(corners);
  }
  /**
   * Serialize one derived drawing as a self-describing SVG sheet.
   *
   * Every line carries its owner, space, layer and role; every region its
   * space, cell, kind, finish and area; every opening its identity, basis and
   * size, as an empty group when it has no outline; every dimension and note
   * its status, as an empty group with its reason when stale; and every gap is
   * a marker, so a sheet cannot look complete while its record says it is not.
   * The root carries the drawing's protocol, view, environment, projection,
   * discipline, scale and digest.
   *
   * The scale is drafting scale: one model metre is `1000 / scale` page
   * millimetres, so a 1:50 plan prints at 1:50, and pen weights and text height
   * are page millimetres. The page is the drawing's extent plus a fixed
   * {@link AutoMovieEngineDrawingSvgMargin} on each side, with y flipped because
   * SVG y grows downward. Numbers are rounded and printed to three decimals and
   * every attribute value is XML-escaped, so one drawing and view yield one
   * byte sequence.
   *
   * Throws an `Error` when the view is not the one the drawing was derived
   * from, or its pen has a weight, dash or text height that is not a positive
   * number.
   *
   * @param props.drawing Drawing to serialize.
   * @param props.view View the drawing was derived from; supplies the pen.
   * @returns The SVG document, lines separated by `\n`, without a trailing
   *   newline.
   */
  export function autoMovieDrawingToSvg(props: IAutoMovieDrawingToSvg.IProps): string {
    const { drawing, view } = props;
    if (view.id !== drawing.view)
      throw new Error(
        `drawing "${drawing.view}" cannot be drawn with the pen of view "${view.id}"`,
      );
    for (const role of AutoMovieEngineDrawingRoles) {
      const weight: number = view.style.weights[role];
      if (weight <= 0)
        throw new Error(
          `drawing view "${view.id}" ${role} stroke weight must be > 0, but was ${weight}`,
        );
      for (const dash of view.style.dashes[role])
        if (dash <= 0)
          throw new Error(
            `drawing view "${view.id}" ${role} dash pattern must hold only numbers > 0, but held ${dash}`,
          );
    }
    if (view.style.textHeight <= 0)
      throw new Error(
        `drawing view "${view.id}" text height must be > 0, but was ${view.style.textHeight}`,
      );

    const perMetre: number = 1000 / drawing.scale;
    const extent: IAutoMovieDrawingExtent = drawing.extent ?? {
      min: { x: 0, y: 0 },
      max: { x: 0, y: 0 },
    };
    const width: number =
      (extent.max.x - extent.min.x) * perMetre +
      AutoMovieEngineDrawingSvgMargin * 2;
    const height: number =
      (extent.max.y - extent.min.y) * perMetre +
      AutoMovieEngineDrawingSvgMargin * 2;
    function at(point: IAutoMovieDrawingPoint): IDrawingToSvgAtResult {
      return {
        x: number(
          (point.x - extent.min.x) * perMetre + AutoMovieEngineDrawingSvgMargin,
        ),
        y: number(
          (extent.max.y - point.y) * perMetre + AutoMovieEngineDrawingSvgMargin,
        ),
      };
    }
    function points(polygon: readonly IAutoMovieDrawingPoint[]): string {
      return polygon
        .map((point: IAutoMovieDrawingPoint): string => {
          const placed: IDrawingToSvgPlaced = at(point);
          return `${placed.x},${placed.y}`;
        })
        .join(" ");
    }
    function stroke(role: AutoMovieDrawingRole): string {
      return number(view.style.weights[role]);
    }

    const body: string[] = [
      ...drawing.regions.map((region: IAutoMovieDrawingRegion): string =>
        tag("polygon", [
          ["class", "automovie-region"],
          ["data-space", region.space],
          ["data-cell", region.cell],
          ["data-kind", region.kind],
          ["data-finish", region.finish ?? ""],
          ["data-area", number(region.area)],
          ["points", points(region.polygon)],
          ["fill", "currentColor"],
          ["fill-opacity", "0.06"],
          ["stroke", "none"],
        ]),
      ),
      ...drawing.lines.map((line: IAutoMovieDrawingLine): string => {
        const from: IDrawingToSvgFrom = at(line.from);
        const to: { x: string; y: string } = at(line.to);
        const dashes: readonly number[] = view.style.dashes[line.role];
        return tag("line", [
          ["class", "automovie-line"],
          ["data-owner", line.owner],
          ["data-space", line.space ?? ""],
          ["data-layer", line.layer],
          ["data-role", line.role],
          ["x1", from.x],
          ["y1", from.y],
          ["x2", to.x],
          ["y2", to.y],
          ["stroke", "currentColor"],
          ["stroke-width", stroke(line.role)],
          ...(dashes.length === 0
            ? []
            : [["stroke-dasharray", dashes.map(number).join(",")] as Attribute]),
        ]);
      }),
      ...drawing.openings.map((mark: IAutoMovieDrawingOpeningMark): string => {
        const identity: Attribute[] = [
          ["class", "automovie-opening"],
          ["data-opening", mark.opening],
          ["data-boundary", mark.boundary],
          ["data-kind", mark.kind],
          ["data-fill", mark.fill ?? ""],
          ["data-basis", mark.basis],
          ["data-width", mark.width === null ? "" : number(mark.width)],
          ["data-height", mark.height === null ? "" : number(mark.height)],
        ];
        // An opening with no outline is still carried, because the schedule
        // counts it and the sheet must agree about how many openings exist.
        return mark.polygon.length < 3
          ? tag("g", identity)
          : tag("polygon", [
              ...identity,
              ["points", points(mark.polygon)],
              ["fill", "none"],
              ["stroke", "currentColor"],
              ["stroke-width", stroke("cut")],
            ]);
      }),
      ...drawing.dimensions.map(
        (dimension: IAutoMovieDrawingDimension): string => {
          if (dimension.status === "stale")
            return tag("g", [
              ["class", "automovie-dimension"],
              ["data-id", dimension.id],
              ["data-status", "stale"],
              ["data-reason", dimension.reason ?? ""],
            ]);
          const from: IDrawingToSvgFromShape = at(dimension.from!);
          const to: { x: string; y: string } = at(dimension.to!);
          return tag("line", [
            ["class", "automovie-dimension"],
            ["data-id", dimension.id],
            ["data-status", "resolved"],
            ["data-measure", dimension.measure],
            ["data-value", number(dimension.value!)],
            ["x1", from.x],
            ["y1", from.y],
            ["x2", to.x],
            ["y2", to.y],
            ["stroke", "currentColor"],
            ["stroke-width", stroke("projected")],
          ]);
        },
      ),
      ...drawing.annotations.map(
        (annotation: IAutoMovieDrawingAnnotation): string => {
          if (annotation.status === "stale")
            return tag("g", [
              ["class", "automovie-annotation"],
              ["data-id", annotation.id],
              ["data-status", "stale"],
              ["data-reason", annotation.reason ?? ""],
            ]);
          const placed: IDrawingToSvgPlacedShape = at(annotation.at!);
          return `  ${tag(
          "text",
          [
            ["class", "automovie-annotation"],
            ["data-id", annotation.id],
            ["data-status", "resolved"],
            ["x", placed.x],
            ["y", placed.y],
            ["font-size", number(view.style.textHeight)],
            ["fill", "currentColor"],
          ],
          false,
        )}${xml(annotation.text)}</text>`;
        },
      ),
      ...drawing.gaps.map((gap: IAutoMovieDrawingGap): string =>
        tag("g", [
          ["class", "automovie-gap"],
          ["data-subject", gap.subject],
          ["data-status", gap.status],
          ["data-reason", gap.reason],
          ["data-remedy", gap.remedy],
        ]),
      ),
    ];

    return [
      tag(
        "svg",
        [
          ["xmlns", "http://www.w3.org/2000/svg"],
          ["width", `${number(width)}mm`],
          ["height", `${number(height)}mm`],
          ["viewBox", `0 0 ${number(width)} ${number(height)}`],
          ["data-automovie-protocol", drawing.protocol],
          ["data-automovie-view", drawing.view],
          ["data-automovie-environment", drawing.environment],
          ["data-automovie-projection", drawing.projection],
          ["data-automovie-discipline", drawing.discipline],
          ["data-automovie-scale", number(drawing.scale)],
          ["data-automovie-digest", drawing.digest],
        ],
        false,
      ),
      ...body,
      "</svg>",
    ].join("\n");
  }
  /**
   * The circular arc one opening-profile edge bulges along, or `null` when the
   * edge is straight.
   *
   * The bulge is the DXF value `tan(|sweep| / 4)`, and a positive bulge leans
   * to the left of the edge's own direction, the same convention `outlineHull`
   * places its sagitta by. The centre therefore sits on the chord's right for a
   * positive bulge, at a signed distance that runs to infinity as the bulge
   * goes to zero, and the sweep runs clockwise, which is what puts the arc on
   * the left. A bulge within {@link AutoMovieEngineOpeningBulgeEpsilon} of zero,
   * or an edge with coincident ends, is straight.
   *
   * @param from Edge start, in profile-frame metres.
   * @param to Edge end, in profile-frame metres.
   * @param bulge The edge's bulge; validation keeps it within `[-1, 1]`.
   * @returns The arc's circle, start angle and signed sweep, or `null`.
   */
  export function autoMovieOpeningArc(
    from: IAutoMoviePlanarPoint,
    to: IAutoMoviePlanarPoint,
    bulge: number,
  ): IAutoMovieOpeningArc | null {
    if (Math.abs(bulge) <= AutoMovieEngineOpeningBulgeEpsilon) return null;
    const dx: number = to.x - from.x;
    const dy: number = to.y - from.y;
    const chord: number = Math.hypot(dx, dy);
    if (chord <= AutoMovieEngineOpeningBulgeEpsilon) return null;
    const offset: number = (chord * (1 - bulge * bulge)) / (4 * bulge);
    const center: IAutoMoviePlanarPoint = {
      x: (from.x + to.x) / 2 + (offset * dy) / chord,
      y: (from.y + to.y) / 2 - (offset * dx) / chord,
    };
    return {
      center,
      radius: Math.hypot(chord / 2, offset),
      start: Math.atan2(from.y - center.y, from.x - center.x),
      sweep: -4 * Math.atan(bulge),
    };
  }
  /**
   * The exact area of an opening's void, in square metres, on the drawing grid.
   *
   * Exact rather than the bounding hull's area, because an area is what glass
   * is ordered by while the hull is what a hole is cut for: the hull errs
   * towards refusing, and carrying that error into a take-off would over-order
   * every arch. The straight polygon's signed area is corrected by each arc's
   * circular segment `r^2 (sweep - sin sweep) / 2` in closed form, not by
   * sampling the chords the drawing drafts. The result is unsigned, so the
   * outline may wind either way, and the profile must be the validated simple
   * outline.
   *
   * @param profile Opening profile with its outline and optional bulges.
   * @returns The void's area in square metres, rounded to the drawing grid.
   */
  export function autoMovieOpeningArea(profile: IAutoMovieOpeningProfile): number {
    let doubled: number = AutoMovieEnginePlanarArea.measureDoubled(
      profile.outline,
    );
    for (let index: number = 0; index < profile.outline.length; ++index) {
      const arc: IAutoMovieOpeningArc | null = autoMovieOpeningArc(
        profile.outline[index]!,
        profile.outline[(index + 1) % profile.outline.length]!,
        profile.bulges?.[index] ?? 0,
      );
      if (arc === null) continue;
      doubled += arc.radius * arc.radius * (arc.sweep - Math.sin(arc.sweep));
    }
    return roundAutoMovieDrawingScalar(Math.abs(doubled) / 2);
  }
  /**
   * The width and height of an opening's void, in its host face's metres, on
   * the drawing grid.
   *
   * Taken from the engine's own bounding hull of the outline rather than a
   * second arithmetic: `builtBoundaryWallCut` hands that hull to the mesh
   * kernel as the rectangle it cuts, and validation holds the void inside its
   * face by the same hull, so the schedule prints the size of the hole the
   * building has. The hull is tight for an arc on a chord parallel to a face
   * axis, such as an arched head or a round oculus written as two half turns,
   * and larger than the arc for a tilted chord.
   *
   * @param profile Opening profile with its outline and optional bulges.
   * @returns Extent along the face's local X (`width`) and Y (`height`).
   */
  export function autoMovieOpeningExtent(
    profile: IAutoMovieOpeningProfile,
  ): IAutoMovieOpeningExtent.IResult {
    const bounds: IOpeningExtentBounds = AutoMovieEnginePlanarGeometry.polygonBounds(
      AutoMovieEnginePlanarGeometry.outlineHull(profile),
    );
    return {
      width: roundAutoMovieDrawingScalar(bounds.max.x - bounds.min.x),
      height: roundAutoMovieDrawingScalar(bounds.max.y - bounds.min.y),
    };
  }
  /**
   * The nominal width and height a set of world corners stands for, on the
   * drawing grid, reading world `+Y` as up.
   *
   * Openings and rooms stand up: the world Y extent is the height, and the
   * wider of the X and Z extents is the width. A leaf lying on its side
   * therefore reads as a wide, thin opening, which is what its bounding extents
   * say, and is why every report of a fill's size labels it as the leaf's and
   * not the hole's. An empty corner set yields non-finite spans, so callers
   * pass at least one corner.
   *
   * @param corners World corners in metres, such as a filling element's
   *   triangle corners or a room box's two extremes.
   * @returns The wider horizontal span as `width` and the vertical span as
   *   `height`, in metres.
   */
  export function autoMovieOpeningFillExtent(
    corners: readonly IAutoMovieVector3[],
  ): IAutoMovieOpeningFillExtent.IResult {
    const spanX: number = span(corners, "x");
    const spanY: number = span(corners, "y");
    const spanZ: number = span(corners, "z");
    return {
      width: roundAutoMovieDrawingScalar(Math.max(spanX, spanZ)),
      height: roundAutoMovieDrawingScalar(spanY),
    };
  }
  /**
   * Whether any edge of an opening profile bulges into a visible arc.
   *
   * Uses the same {@link AutoMovieEngineOpeningBulgeEpsilon} threshold as
   * `openingArc`, so a profile reported here as arced has a bulge the drafted
   * outline and the measured area also treat as curved, unless that edge's ends
   * coincide. Absent bulges mean every edge is straight.
   *
   * @param profile Opening profile to inspect.
   * @returns `true` when at least one bulge exceeds the straight-edge
   *   threshold.
   */
  export function autoMovieOpeningHasArc(profile: IAutoMovieOpeningProfile): boolean {
    return (profile.bulges ?? []).some(
      (bulge: number): boolean =>
        Math.abs(bulge) > AutoMovieEngineOpeningBulgeEpsilon,
    );
  }
  /**
   * The nominal width and height of one opening, and what they were measured
   * from, or `null` when nothing in the design sizes it.
   *
   * The opening's own void wins: it is the only record that describes the hole,
   * and its size is the hull the wall kernel cuts (`basis: "profile"`). Without
   * one, the filling element's world extent stands in (`basis: "fill"`), which
   * is the leaf and not the hole, so every caller labels it. An opening with
   * neither, or whose fill has no environment-owned model or no triangles, is
   * `null`. The drawing and the schedule both read this, so a sheet and a
   * schedule cannot size one opening two ways.
   *
   * @param design Index of the validated design that owns the opening.
   * @param opening Opening to size.
   * @returns The basis and the size in metres on the drawing grid, or `null`.
   */
  export function autoMovieOpeningNominalExtent(
    design: IAutoMovieDrawingDesignIndex,
    opening: IAutoMovieBuiltOpening,
  ): IAutoMovieOpeningNominalExtent.IResult {
    return openingNominalExtent(design, opening, () =>
      opening.fill === null ? undefined : elementOf(design, opening.fill),
    );
  }
  /**
   * Flatten a profile outline into the points a drawing drafts it through.
   *
   * Each edge contributes its start point, and a bulged edge then contributes
   * the interior chord points of its arc at a fixed angular step of
   * {@link AutoMovieEngineDrawingArcStep}, so the returned ring is an implicitly
   * closed polyline in the profile's planar frame. The density is fixed rather
   * than adaptive so a drawing's linework, and its digest, depend on the design
   * and not on the size of the arc.
   *
   * This is drafting, not measurement: the schedule reads the hull through
   * `openingExtent` and the take-off reads the exact area through
   * `openingArea`, and neither reads these chords.
   *
   * @param profile Opening profile with its outline and optional bulges.
   * @returns The drafted ring, in profile-frame metres.
   */
  export function autoMovieOpeningOutlinePoints(
    profile: IAutoMovieOpeningProfile,
  ): IAutoMoviePlanarPoint[] {
    const points: IAutoMoviePlanarPoint[] = [];
    for (let index: number = 0; index < profile.outline.length; ++index) {
      const from: IAutoMoviePlanarPoint = profile.outline[index]!;
      const to: IAutoMoviePlanarPoint =
        profile.outline[(index + 1) % profile.outline.length]!;
      points.push(from);
      const arc: IAutoMovieOpeningArc | null = autoMovieOpeningArc(
        from,
        to,
        profile.bulges?.[index] ?? 0,
      );
      if (arc === null) continue;
      const steps: number = Math.max(
        1,
        Math.ceil(Math.abs(arc.sweep) / AutoMovieEngineDrawingArcStep),
      );
      for (let step: number = 1; step < steps; ++step) {
        const angle: number = arc.start + (arc.sweep * step) / steps;
        points.push({
          x: arc.center.x + arc.radius * Math.cos(angle),
          y: arc.center.y + arc.radius * Math.sin(angle),
        });
      }
    }
    return points;
  }
  /**
   * Keep only the part of a triangle soup beyond the cut plane, the side a cut
   * leaves standing.
   *
   * Each triangle is clipped against the plane, with corners within
   * {@link AutoMovieEngineDrawingEpsilon} of it kept, and the surviving convex
   * polygon is re-fanned into triangles that keep the source winding. New edges
   * lying in the plane are exactly what the cut linework draws, and the drafter
   * drops their silhouette so no segment is drafted twice.
   *
   * @param frame Page basis whose origin and normal define the cut plane.
   * @param triangles World triangles of one drawable.
   * @returns The kept triangles, in input order, in world metres.
   */
  export function clipAutoMovieDrawingTriangles(
    frame: IAutoMovieDrawingFrame,
    triangles: readonly IAutoMovieDrawingTriangle[],
  ): IAutoMovieDrawingTriangle[] {
    const kept: IAutoMovieDrawingTriangle[] = [];
    for (const triangle of triangles) {
      const corners: IAutoMovieVector3[] = [triangle.a, triangle.b, triangle.c];
      const distances: number[] = corners.map(
        (corner: IAutoMovieVector3): number =>
          autoMovieDrawingPlaneDistance(frame, corner),
      );
      const polygon: IAutoMovieVector3[] = [];
      for (let index: number = 0; index < 3; ++index) {
        const next: number = (index + 1) % 3;
        const da: number = distances[index]!;
        const db: number = distances[next]!;
        if (da <= AutoMovieEngineDrawingEpsilon) polygon.push(corners[index]!);
        if (da * db < 0)
          polygon.push(
            AutoMovieEngineVector3.prepareLerp(
              corners[index]!,
              corners[next]!,
            )(da / (da - db)),
          );
      }
      for (let index: number = 1; index + 1 < polygon.length; ++index)
        kept.push({
          a: polygon[0]!,
          b: polygon[index]!,
          c: polygon[index + 1]!,
        });
    }
    return kept;
  }
  /**
   * Derive one drawing from one design and one view.
   *
   * Throws an `Error` when the design fails `validateBuiltEnvironment`, naming
   * the first violation, because a drawing of a graph that does not resolve
   * would be a picture of nothing handed on as evidence. Throws when the view
   * is degenerate, as `drawingFrame` describes, and when it declares two
   * dimensions or two annotations with one id, since a consumer addresses them
   * by id.
   *
   * Everything is computed from the design: lines from element and face-only
   * boundary geometry in each element's current operating state, regions from
   * the cells a cutting view passes through, opening marks from each opening's
   * void or fill, and dimensions and notes from the features their targets pin.
   * Nothing produced here may be read back into the design. What cannot be
   * computed is reported in {@link IAutoMovieDrawing.gaps} rather than omitted,
   * because a sheet that silently leaves something out reads as a building
   * without it. Openings are marked whatever the kind filter says, because the
   * schedule counts them all, and only the space filter selects them.
   *
   * The digest is SHA-256 over the canonical JSON of every other field.
   * Identical canonical payloads give identical digests; a shared digest does
   * not prove field equality because SHA-256 collisions are possible.
   *
   * @param props.environment Design the drawing is taken from.
   * @param props.view View that decides the cut, the direction, the filters and
   *   the targets.
   * @returns The drawing, with sorted lines, regions, openings and gaps and the
   *   view's own dimension and note order.
   */
  export function deriveAutoMovieDrawing(
    props: IAutoMovieDeriveDrawing.IProps,
  ): IAutoMovieDrawing {
    const {
      environment,
      view,
    }: { environment: IAutoMovieBuiltEnvironment; view: IAutoMovieDrawingView } =
      props;
    const validated: IAutoMovieValidation = AutoMovieEngineArchitecture.validateBuiltEnvironment(
      {
        environment,
      },
    );
    if (validated.success === false) {
      const first: (typeof validated.violations)[number] =
        validated.violations[0]!;
      throw new Error(
        `built environment "${environment.id}" is invalid at ${first.path}: ${first.expected}`,
      );
    }
    requireUniqueIds(view, "dimension", view.dimensions);
    requireUniqueIds(view, "annotation", view.annotations);
    const frame: IAutoMovieDrawingFrame = autoMovieDrawingFrame(view);
    const cut: boolean = autoMovieDrawingHasCut(view.projection);
    const spaces: Set<string> | null = autoMovieDrawingIncludedSpaces(
      environment,
      view,
    );
    const drawn = (kind: string, space: string | null): boolean =>
      (view.elementKinds.length === 0 || view.elementKinds.includes(kind)) &&
      (spaces === null || (space !== null && spaces.has(space)));
    const openingsInView = visibleOpenings(environment, spaces);
    const design: IAutoMovieDrawingDesignIndex = indexAutoMovieDrawingDesign(
      environment,
      drawingPartDemand(
        environment,
        [
          ...environment.elements.filter((element) => drawn(element.kind, element.space)).map((element) => element.id),
          ...openingFillElements(openingsInView),
        ],
        [
          ...view.dimensions.flatMap((dimension) => [dimension.from, dimension.to]),
          ...view.annotations.map((annotation) => annotation.target),
        ],
      ),
    );
    const gaps: IAutoMovieDrawingGap[] = [];

    // A space filter naming a space the design does not declare is a dangling
    // reference, reported once per distinct name. An element kind is an open
    // vocabulary with no registry, so a kind matching nothing is an honest empty
    // sheet rather than a mistake.
    const declared: Set<string> = new Set(
      environment.spaces.map((space: IAutoMovieBuiltSpace): string => space.id),
    );
    const unknownSpaces: string[] = [...new Set(view.spaces)]
      .filter((id: string): boolean => !declared.has(id))
      .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    if (unknownSpaces.length !== 0)
      gaps.push({
        subject: "view-space-filter",
        status: "not-run",
        reason: `the view restricts itself to ${unknownSpaces.length} space(s) this design does not declare (${unknownSpaces.join(", ")}), so nothing could be selected for them`,
        remedy:
          "name a space the design declares, or clear the filter to draw every space",
      });

    const drafted: IDeriveDrawingDrafted = draftAutoMovieDrawingLines({
      environment,
      view,
      frame,
      design,
      cut,
      drawn,
    });
    if (drafted.unresolvedModels !== 0)
      gaps.push({
        subject: "external-model-geometry",
        status: "not-run",
        reason: `${drafted.unresolvedModels} drawn element(s) cite a builder-owned runtime model whose geometry this design does not carry`,
        remedy:
          "author the element's geometry as an environment-owned model, or derive the drawing after the builder has resolved the external asset",
      });

    const regions: IAutoMovieDrawingRegion[] = cut
      ? sectionRegions(environment, frame, design, spaces, gaps)
      : [];
    const openings: IAutoMovieDrawingOpeningMark[] = markOpenings(
      openingsInView,
      frame,
      design,
      gaps,
    );
    gaps.push(...FIXED_GAPS);

    const dimensions: IAutoMovieDrawingDimension[] = view.dimensions.map(
      (spec: IAutoMovieDrawingDimensionSpec): IAutoMovieDrawingDimension =>
        dimensionOf(environment, design, frame, spec),
    );
    const annotations: IAutoMovieDrawingAnnotation[] = view.annotations.map(
      (spec: IAutoMovieDrawingAnnotationSpec): IAutoMovieDrawingAnnotation => {
        const resolution: IAutoMovieDrawingFeatureResolution =
          resolveAutoMovieDrawingFeature(environment, spec.target, design);
        return resolution.status === "stale"
          ? {
              id: spec.id,
              text: spec.text,
              status: "stale",
              at: null,
              reason: resolution.reason,
            }
          : {
              id: spec.id,
              text: spec.text,
              status: "resolved",
              at: roundAutoMovieDrawingPoint(
                projectAutoMovieDrawingPoint(frame, resolution.point!),
              ),
              reason: null,
            };
      },
    );
    if (
      annotations.some(
        (annotation: IAutoMovieDrawingAnnotation): boolean =>
          annotation.status === "resolved",
      )
    )
      gaps.push({
        subject: "note-text-extent",
        status: "unsupported",
        reason:
          "a note resolves to the page point its text is set from, and the width and height of the glyphs that text becomes are not measured, because the derivation carries no font metrics",
        remedy:
          "read the note's position as an anchor and measure the set text in whatever renders it; the drawing's extent holds every note's anchor and not necessarily its last letter",
      });
    gaps.sort(
      (left: IAutoMovieDrawingGap, right: IAutoMovieDrawingGap): number =>
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(
          left.subject,
          right.subject,
        ),
    );

    const drawing: Omit<IAutoMovieDrawing, "digest"> = {
      version: 1,
      protocol: "automovie.drawing.v1",
      view: view.id,
      projection: view.projection,
      discipline: view.discipline,
      scale: view.scale,
      environment: environment.id,
      frame: {
        origin: roundAutoMovieDrawingVector(frame.origin),
        right: roundAutoMovieDrawingVector(frame.right),
        up: roundAutoMovieDrawingVector(frame.up),
        normal: roundAutoMovieDrawingVector(frame.normal),
      },
      extent: autoMovieDrawingExtent({
        lines: drafted.lines,
        regions,
        openings,
        dimensions,
        annotations,
      }),
      lines: drafted.lines,
      regions,
      openings,
      dimensions,
      annotations,
      gaps,
    };
    return {
      ...drawing,
      digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize(drawing),
      ),
    };
  }
  /**
   * Schedule every declared space, opening or connector of one design.
   *
   * Throws an `Error` naming the first violation when the design fails
   * `validateBuiltEnvironment`. The schedule and the drawing are two readings
   * of one graph: rows come from the design's own records, so `total` is the
   * number of spaces, openings or connectors it declares, and the row counts
   * sum to it by construction.
   *
   * Openings and connectors are grouped into type rows by kind, model, nominal
   * size and basis; a room is its own row, because two alike rooms are still
   * two rooms to visit. Rows are ordered by kind, model, size, basis and first
   * member, and marked `<kind>-NN` in that order. A row names at most
   * {@link AutoMovieEngineDrawingScheduleMaxMembers} members and counts the
   * rest.
   *
   * An opening's size comes from its authored void or its fill's world extent,
   * labelled fill because the leaf is not the hole; with neither source its
   * sizes remain null and unmeasured. A connector uses its narrowest and lowest
   * declared section. Room rows carry declared-volume and measured-content
   * boxes plus graph relations. A grouped opening/connector row keeps the first
   * sorted occurrence's place, so that location does not describe every member;
   * missing schedule content is stated in gaps.
   *
   * The digest is SHA-256 over the canonical JSON of every other field.
   *
   * This function takes no drawing view and applies no view space or
   * element-kind filter. A space row also includes semantic or unlocated
   * containers, so the whole-design total need not equal the visible members of
   * a filtered drawing. The member-name limit bounds each returned row's named
   * prefix, while occurrences and grouping still process the full selected
   * subject population.
   *
   * @param props.environment Design the schedule is derived from.
   * @param props.subject What to schedule.
   * @returns The schedule record.
   */
  export function deriveAutoMovieDrawingSchedule(
    props: IAutoMovieDeriveDrawingSchedule.IProps,
  ): IAutoMovieDrawingSchedule {
    const {
      environment,
      subject,
    }: {
      environment: IAutoMovieBuiltEnvironment;
      subject: AutoMovieDrawingScheduleSubject;
    } = props;
    const validated: IAutoMovieValidation = AutoMovieEngineArchitecture.validateBuiltEnvironment(
      {
        environment,
      },
    );
    if (validated.success === false) {
      const first: (typeof validated.violations)[number] =
        validated.violations[0]!;
      throw new Error(
        `built environment "${environment.id}" is invalid at ${first.path}: ${first.expected}`,
      );
    }
    const occurrences: IOccurrence[] =
      subject === "space"
        ? spaceOccurrences(environment)
        : subject === "opening"
          ? openingOccurrences(environment)
          : connectorOccurrences(environment);

    const grouped: Map<string, IOccurrence[]> = new Map();
    for (const occurrence of occurrences) {
      const key: string =
        subject === "space"
          ? occurrence.id
          : JSON.stringify([
              occurrence.kind,
              occurrence.model,
              occurrence.width,
              occurrence.height,
              occurrence.basis,
            ]);
      const bucket: IOccurrence[] | undefined = grouped.get(key);
      if (bucket === undefined) grouped.set(key, [occurrence]);
      else bucket.push(occurrence);
    }
    const marks: Map<string, number> = new Map();
    const rows: IAutoMovieDrawingScheduleRow[] = [...grouped.values()]
      .map((bucket: IOccurrence[]): IOccurrence[] =>
        bucket.sort(compareOccurrences),
      )
      .sort((left: IOccurrence[], right: IOccurrence[]): number =>
        compareOccurrences(left[0]!, right[0]!),
      )
      .map((bucket: IOccurrence[]): IAutoMovieDrawingScheduleRow => {
        const head: IOccurrence = bucket[0]!;
        const ordinal: number = (marks.get(head.kind) ?? 0) + 1;
        marks.set(head.kind, ordinal);
        const members: string[] = bucket
          .map((occurrence: IOccurrence): string => occurrence.id)
          .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
        return {
          mark: `${head.kind}-${String(ordinal).padStart(2, "0")}`,
          kind: head.kind,
          model: head.model,
          width: head.width,
          height: head.height,
          count: bucket.length,
          members: members.slice(0, AutoMovieEngineDrawingScheduleMaxMembers),
          omittedMembers: Math.max(
            0,
            members.length - AutoMovieEngineDrawingScheduleMaxMembers,
          ),
          basis: head.basis,
          place: head.place,
        };
      });

    const gaps: IAutoMovieDrawingGap[] = scheduleGaps(subject, rows);
    const schedule: Omit<IAutoMovieDrawingSchedule, "digest"> = {
      version: 1,
      protocol: "automovie.drawing-schedule.v1",
      environment: environment.id,
      subject,
      rows,
      total: occurrences.length,
      gaps,
    };
    return {
      ...schedule,
      digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize(schedule),
      ),
    };
  }
  /**
   * Draft every line one view draws of one validated design, classified by its
   * relation to the cut plane, deduplicated and in canonical order.
   *
   * Drawables are the elements with an environment-owned model and the
   * boundaries that carry a face and are realized by no element, each kept only
   * when `drawn` accepts its kind and space; a boundary is accepted through any
   * space it separates and carries its first space, so a party wall reads the
   * same on both rooms' sheets. An element citing a builder-owned runtime model
   * cannot be drawn and is counted in `unresolvedModels` for the caller's gap.
   *
   * Each drawable is classified by its nearest and deepest corner: wholly on
   * the viewer's side of a cut it is `overhead` while within `view.overhead`
   * and omitted beyond it; wholly deeper than `view.depth` it is `hidden`;
   * otherwise a cut view drafts its section as `cut` and the silhouette of what
   * stands beyond the plane as `projected`. Silhouettes lying in the cut plane
   * are dropped because the cut already draws them. Points are rounded onto the
   * grid, zero-length strokes are dropped, each stroke runs from its smaller
   * point, identical strokes are merged, and the result is sorted by role
   * order, layer, owner and points.
   *
   * @param props.environment The validated design.
   * @param props.view The view whose depth bands apply.
   * @param props.frame The view's resolved page basis.
   * @param props.design Index of `environment`.
   * @param props.cut Whether the view's projection cuts.
   * @param props.drawn Whether a kind and space pass the view's filters.
   * @returns The sorted lines and the count of undrawable elements.
   */
  export function draftAutoMovieDrawingLines(
    props: IAutoMovieDraftDrawingLines.IProps,
  ): IAutoMovieDraftDrawingLines.IResult {
    const { environment, view, frame, design, cut, drawn } = props;
    const drawables: IDrawable[] = [];
    let unresolvedModels: number = 0;
    for (const element of environment.elements) {
      if (!drawn(element.kind, element.space)) continue;
      if (element.model === null) continue;
      const model: IAutoMovieModel | undefined = modelOf(design, element.model);
      if (model === undefined) {
        ++unresolvedModels;
        continue;
      }
      drawables.push(elementDrawable(design, element, model));
    }
    for (const boundary of environment.boundaries) {
      if (boundary.face === undefined || boundary.elements.length !== 0) continue;
      if (
        !boundary.spaces.some((candidate: string): boolean =>
          drawn(boundary.kind, candidate),
        )
      )
        continue;
      drawables.push(boundaryDrawable(boundary));
    }

    const drafted: IAutoMovieDrawingLine[] = [];
    for (const drawable of drawables) {
      if (drawable.triangles.length === 0) continue;
      const distance: IDraftDrawingLinesDistance = autoMovieDrawingRange(
        cornerDistances(frame, drawable.triangles),
      );
      if (cut && distance.min > AutoMovieEngineDrawingEpsilon) {
        if (view.overhead === null || distance.min > view.overhead) continue;
        draftSilhouette(drafted, drawable, "overhead", frame, cut);
        continue;
      }
      if (view.depth !== null && distance.max < -view.depth) {
        draftSilhouette(drafted, drawable, "hidden", frame, cut);
        continue;
      }
      if (cut)
        for (const edge of autoMovieDrawingCutEdges(frame, drawable.triangles))
          draftEdge(drafted, drawable, "cut", frame, edge);
      draftSilhouette(drafted, drawable, "projected", frame, cut);
    }

    // Two edges of one solid can project onto one page stroke, such as the near
    // and far rings of a wall seen face-on, and a drawing draws each stroke once.
    const unique: Map<string, IAutoMovieDrawingLine> = new Map();
    for (const line of drafted) unique.set(lineKey(line), line);
    return {
      lines: [...unique.values()].sort(compareLines),
      unresolvedModels,
    };
  }
  /**
   * Index one validated built environment for a drawing derivation.
   *
   * Builds the id lookups every derivation needs, stages every element with
   * `builtEnvironmentWorldMatrices` in its current operating state, and wraps
   * the model-frame triangles of the parts the derivation requests. All
   * consumers of those parts share the prepared triangles.
   *
   * The environment must be valid: parents must resolve and be acyclic, as
   * `validateBuiltEnvironment` enforces, or staging throws.
   *
   * @param environment Validated design to index.
   * @param includes Part demand when the derivation knows which parts it uses.
   * @returns The index, owned by the caller for one derivation.
   */
  export function indexAutoMovieDrawingDesign(
    environment: IAutoMovieBuiltEnvironment,
    includes: (model: IAutoMovieModel, part: IAutoMovieModelPart) => boolean = () => true,
  ): IAutoMovieDrawingDesignIndex {
    const matrices: number[][] = AutoMovieEngineBuiltEnvironment.environmentWorldMatrices(
      environment,
    );
    const tessellated = new Map<IAutoMovieModel, Map<IAutoMovieModelPart, ReadDrawingTriangles>>();
    for (const model of environment.models) {
      const parts = new Map<IAutoMovieModelPart, ReadDrawingTriangles>();
      for (const part of model.parts) {
        if (!includes(model, part) || parts.has(part)) continue;
        try {
          const triangles = autoMovieDrawingPartTriangles(model, part);
          parts.set(part, () => triangles);
        } catch (error) {
          parts.set(part, (): never => {
            throw error;
          });
        }
      }
      if (parts.size > 0) tessellated.set(model, parts);
    }
    return {
      elements: environment.elements,
      models: environment.models,
      boundaries: environment.boundaries,
      matrices,
      partTriangles: (
        model: IAutoMovieModel,
        part: IAutoMovieModelPart,
      ): readonly IAutoMovieDrawingTriangle[] => {
        const read = tessellated.get(model)?.get(part);
        return read === undefined ? autoMovieDrawingPartTriangles(model, part) : read();
      },
    };
  }
  /**
   * Measure everything the design can answer for, and name everything it
   * cannot.
   *
   * Throws an `Error` when `maxContributors` is not a positive safe integer or
   * the design fails `validateBuiltEnvironment`. Every number is arithmetic
   * over authored geometry: a support surface's plan footprint area with holes
   * subtracted, attributed to its space; a space's volume as its shell's exact
   * volume or the sum of its cells' volumes; an opening void's exact area with
   * arcs; a connector route's polyline length; and counts of elements by kind,
   * openings by kind and model occurrences by model. Nothing is looked up,
   * defaulted or carried over from a previous revision.
   *
   * Every subject in {@link AutoMovieEngineQuantitySubjects} gets one finding,
   * so an absent quantity is a stated zero rather than a missing row. A finding
   * names its largest owners up to the bound, counts and sums the rest, and
   * says whether its total is exact; the space-volume total is approximate
   * because overlapping cells are summed. What cannot be measured is a gap. The
   * digest is SHA-256 over the canonical JSON of every other field.
   *
   * @param props.environment Design the quantities are measured from.
   * @param props.maxContributors Owners named per finding; defaults to
   *   {@link AutoMovieEngineQuantityMaxContributors}.
   * @returns The quantity report.
   */
  export function measureAutoMovieQuantities(
    props: IAutoMovieMeasureQuantities.IProps,
  ): IAutoMovieQuantityReport {
    const {
      environment,
    }: { environment: IAutoMovieBuiltEnvironment; maxContributors?: number } =
      props;
    const bound: number =
      props.maxContributors ?? AutoMovieEngineQuantityMaxContributors;
    if (bound < 1)
      throw new Error(
        `quantity report contributor bound must be at least 1, but was ${bound}`,
      );
    const validated: IAutoMovieValidation = AutoMovieEngineArchitecture.validateBuiltEnvironment(
      {
        environment,
      },
    );
    if (validated.success === false) {
      const first: (typeof validated.violations)[number] =
        validated.violations[0]!;
      throw new Error(
        `built environment "${environment.id}" is invalid at ${first.path}: ${first.expected}`,
      );
    }
    const gaps: IAutoMovieDrawingGap[] = [];
    const measured: Map<AutoMovieQuantitySubject, Map<string, number>> = new Map(
      AutoMovieEngineQuantitySubjects.map(
        (
          subject: AutoMovieQuantitySubject,
        ): [AutoMovieQuantitySubject, Map<string, number>] => [
          subject,
          new Map(),
        ],
      ),
    );
    function add(
      subject: AutoMovieQuantitySubject,
      owner: string,
      value: number,
    ): void {
      const owners: Map<string, number> = measured.get(subject)!;
      owners.set(owner, (owners.get(owner) ?? 0) + value);
    }

    for (const entry of environment.surfaces)
      add(
        "space-floor-area",
        entry.space,
        AutoMovieEngineSpace.footprintArea(
          AutoMovieEngineSpace.surfaceFootprint(entry.surface),
        ),
      );

    let unmeasuredCells: number = 0;
    const faceted: string[] = [];
    for (const space of environment.spaces) {
      if (space.fidelity === "faceted") faceted.push(space.id);
      if (space.shell !== undefined) {
        add(
          "space-volume",
          space.id,
          AutoMovieEngineBuiltEnvironment.spaceShellVolume(space.shell),
        );
        continue;
      }
      for (const cell of space.cells) {
        const volume: number | null = autoMovieDrawingCellVolume(cell.planes);
        if (volume === null) {
          ++unmeasuredCells;
          continue;
        }
        add("space-volume", space.id, volume);
      }
    }
    if (faceted.length !== 0)
      gaps.push({
        subject: "curved-space-boundary",
        status: "unsupported",
        reason: `${faceted.length} logical space(s) (${faceted.sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds).join(", ")}) declare their stated volume faceted, so their measured volume and floor area are the flats they were written as and not the curved region those flats stand for`,
        remedy:
          "read the total as the authored faceted geometry; no enclosing curved region or error bound is declared, and measuring one needs its own curved boundary representation",
      });
    if (unmeasuredCells !== 0)
      gaps.push({
        subject: "unbounded-space-cell",
        status: "not-run",
        reason: `${unmeasuredCells} logical cell(s) are unbounded or degenerate, so no volume could be computed for them and they contribute nothing to their space's total`,
        remedy:
          "close each cell with enough half-spaces to bound a solid, or split the region into bounded cells",
      });

    let unprovenOpenings: number = 0;
    for (const opening of environment.openings) {
      add("opening-count", opening.kind, 1);
      if (opening.profile === undefined) {
        ++unprovenOpenings;
        continue;
      }
      add("opening-area", opening.id, autoMovieOpeningArea(opening.profile));
    }
    if (unprovenOpenings !== 0)
      gaps.push({
        subject: "opening-area",
        status: "not-run",
        reason: `${unprovenOpenings} opening(s) declare no void on a boundary face, so the area they remove from their host cannot be measured`,
        remedy:
          "author the opening's profile on a boundary that carries a face, then re-measure",
      });

    for (const connector of environment.connectors) {
      let length: number = 0;
      for (let index: number = 1; index < connector.route.length; ++index)
        length += AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            connector.route[index]!,
            connector.route[index - 1]!,
          ),
        );
      add("connector-length", connector.id, length);
    }

    for (const element of environment.elements) {
      add("element-count", element.kind, 1);
      if (element.model !== null) add("model-occurrence-count", element.model, 1);
    }

    gaps.push(...MEASURE_AUTO_MOVIE_QUANTITIES_FIXED_GAPS);
    gaps.sort(
      (left: IAutoMovieDrawingGap, right: IAutoMovieDrawingGap): number =>
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(
          left.subject,
          right.subject,
        ),
    );

    const report: Omit<IAutoMovieQuantityReport, "digest"> = {
      version: 1,
      protocol: "automovie.quantity.v1",
      environment: environment.id,
      findings: AutoMovieEngineQuantitySubjects.map(
        (subject: AutoMovieQuantitySubject): IAutoMovieQuantityFinding =>
          finding(subject, measured.get(subject)!, bound),
      ),
      gaps,
    };
    return {
      ...report,
      digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize(report),
      ),
    };
  }
  /**
   * Project one world point orthographically onto the view's page, unrounded.
   *
   * The page coordinates are the point's offset from the frame origin measured
   * along the frame's right and up axes, in metres; depth along the normal is
   * dropped. Callers round onto the drawing grid when they store the result.
   *
   * @param frame Orthonormal page basis of the view.
   * @param point World point in metres.
   * @returns The page point in metres.
   */
  export function projectAutoMovieDrawingPoint(
    frame: IAutoMovieDrawingFrame,
    point: IAutoMovieVector3,
  ): IAutoMovieDrawingPoint {
    const local: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      frame.origin,
    );
    return {
      x: AutoMovieEngineVector3.dot(local, frame.right),
      y: AutoMovieEngineVector3.dot(local, frame.up),
    };
  }
  /**
   * Resolve one pinned feature against the design as it stands now.
   *
   * A target stores where a feature is, not what it measured, so moving a wall
   * moves its dimension and changes its number; and it may store how many
   * features of its kind existed, so replacing a wall with a differently shaped
   * one is reported stale instead of relocating the note onto whichever feature
   * inherited the index. A feature that cannot be found is never approximated
   * to the nearest surviving one.
   *
   * Features are read from the element's world geometry in its current
   * operating state: `axis` is one of the element's three local axes (origin
   * and unit direction); `vertex` and `edge` index the welded corners and
   * undirected edges in coordinate order on the drawing grid, an edge resolving
   * to its midpoint and unit direction; `face` indexes the triangles in part
   * and mesh order and resolves to the triangle's centroid; `centroid` is the
   * mean of the welded corners, which is a vertex average rather than a volume
   * centroid. Every failure is a `stale` result whose `reason` names the cause
   * and whose `count` is the current feature count where one exists.
   *
   * @param environment The validated design.
   * @param feature The pinned target.
   * @param design Index of `environment` to reuse; built from it when omitted.
   * @returns The resolved world point and direction, or a stale result.
   */
  export function resolveAutoMovieDrawingFeature(
    environment: IAutoMovieBuiltEnvironment,
    feature: IAutoMovieDrawingFeature,
    design: IAutoMovieDrawingDesignIndex = indexAutoMovieDrawingDesign(
      environment,
      drawingPartDemand(environment, [], [feature]),
    ),
  ): IAutoMovieDrawingFeatureResolution {
    const element: IAutoMovieBuiltElement | undefined =
      elementOf(design, feature.element);
    if (element === undefined)
      return stale(
        `built environment "${environment.id}" has no element "${feature.element}"`,
      );

    if (feature.kind === "axis") {
      // Integral on purpose: a fractional index names no axis, and would
      // otherwise produce a zero direction reported as a collapsed scale.
      if (!AXIS_INDICES.includes(feature.index))
        return stale(
          `element "${element.id}" axis index must be 0, 1 or 2, but was ${feature.index}`,
        );
      if (feature.count !== null && feature.count !== 3)
        return stale(
          `element "${element.id}" has 3 axes, but the target was authored against ${feature.count}`,
          3,
        );
      const matrix: number[] = design.matrices[
        design.elements.findIndex(
          (candidate: IAutoMovieBuiltElement): boolean =>
            candidate.id === element.id,
        )
      ]!;
      const origin: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformPoint(
        matrix,
        AutoMovieEngineVector3.create(),
      );
      const tip: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformPoint(
        matrix,
        AutoMovieEngineVector3.create(
          feature.index === 0 ? 1 : 0,
          feature.index === 1 ? 1 : 0,
          feature.index === 2 ? 1 : 0,
        ),
      );
      const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        tip,
        origin,
      );
      if (AutoMovieEngineVector3.length(direction) === 0)
        return stale(
          `element "${element.id}" axis ${feature.index} is collapsed by its own scale, so it has no direction`,
        );
      return {
        status: "resolved",
        point: origin,
        direction: AutoMovieEngineVector3.normalize(direction),
        count: 3,
        reason: null,
      };
    }

    if (element.model === null)
      return stale(
        `element "${element.id}" has no model, so it carries no "${feature.kind}" feature`,
      );
    const model: IAutoMovieModel | undefined = modelOf(design, element.model);
    if (model === undefined)
      return stale(
        `element "${element.id}" cites runtime model "${element.model}", whose geometry this design does not carry`,
      );
    const parts: IAutoMovieModelPart[] =
      feature.part === null
        ? model.parts
        : model.parts.filter(
            (part: IAutoMovieModelPart): boolean => part.id === feature.part,
          );
    if (parts.length === 0)
      return stale(`model "${model.id}" has no part "${String(feature.part)}"`);
    const triangles: IAutoMovieDrawingTriangle[] = autoMovieDrawingElementTriangles(
      design,
      element,
      model,
      parts,
    );

    if (feature.kind === "centroid") {
      if (feature.index !== 0)
        return stale(
          `element "${element.id}" centroid index must be 0, but was ${feature.index}`,
        );
      if (feature.count !== null && feature.count !== 1)
        return stale(
          `element "${element.id}" has 1 centroid, but the target was authored against ${feature.count}`,
          1,
        );
      const vertices: IWelded[] = canonicalVertices(triangles);
      if (vertices.length === 0)
        return stale(
          `element "${element.id}" has no geometry, so it has no centroid`,
        );
      return {
        status: "resolved",
        point: AutoMovieEngineVector3.scale(
          vertices.reduce(
            (sum: IAutoMovieVector3, vertex: IWelded): IAutoMovieVector3 =>
              AutoMovieEngineVector3.add(sum, vertex.point),
            AutoMovieEngineVector3.create(),
          ),
          1 / vertices.length,
        ),
        direction: null,
        count: 1,
        reason: null,
      };
    }

    if (feature.kind === "vertex") {
      const vertices: IWelded[] = canonicalVertices(triangles);
      const guard: IAutoMovieDrawingFeatureResolution | null = check(
        feature,
        vertices,
        element.id,
        "vertex",
      );
      if (guard !== null) return guard;
      return {
        status: "resolved",
        point: vertices[feature.index]!.point,
        direction: null,
        count: vertices.length,
        reason: null,
      };
    }

    if (feature.kind === "edge") {
      const edges: IWeldedEdge[] = canonicalEdges(triangles);
      const guard: IAutoMovieDrawingFeatureResolution | null = check(
        feature,
        edges,
        element.id,
        "edge",
      );
      if (guard !== null) return guard;
      const edge: IWeldedEdge = edges[feature.index]!;
      return {
        status: "resolved",
        point: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(edge.from.point, edge.to.point),
          0.5,
        ),
        direction: AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(edge.to.point, edge.from.point),
        ),
        count: edges.length,
        reason: null,
      };
    }

    const guard: IAutoMovieDrawingFeatureResolution | null = check(
      feature,
      triangles,
      element.id,
      "face",
    );
    if (guard !== null) return guard;
    const face: IAutoMovieDrawingTriangle = triangles[feature.index]!;
    return {
      status: "resolved",
      point: AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(face.a, face.b),
          face.c,
        ),
        1 / 3,
      ),
      direction: null,
      count: triangles.length,
      reason: null,
    };
  }
  /**
   * Round both coordinates of a page point onto the drawing grid.
   *
   * Every page point a drawing stores passes through here, so lines, regions,
   * opening outlines, dimension ends and note anchors share one precision and a
   * point never carries `-0`.
   *
   * @param point Page point in metres.
   * @returns A new page point on the grid.
   */
  export function roundAutoMovieDrawingPoint(
    point: IAutoMovieDrawingPoint,
  ): IAutoMovieDrawingPoint {
    return {
      x: roundAutoMovieDrawingScalar(point.x),
      y: roundAutoMovieDrawingScalar(point.y),
    };
  }
  /**
   * Round one drawing scalar onto the fixed output grid of
   * {@link AutoMovieEngineDrawingDecimals} decimal places.
   *
   * Halves round towards positive infinity, as `Math.round` does, and negative
   * zero is normalized to zero: `-0` and `0` stringify differently in a
   * digest's input, so without it a digest would depend on which side of an
   * axis a value approached from.
   *
   * @param value Scalar in the drawing's units, usually metres or square
   *   metres.
   * @returns The value on the grid, never `-0`.
   */
  export function roundAutoMovieDrawingScalar(value: number): number {
    const rounded: number = Math.round(value * FACTOR) / FACTOR;
    return Object.is(rounded, -0) ? 0 : rounded;
  }
  /**
   * Round all three components of a world vector onto the drawing grid.
   *
   * Used for the world values a drawing or schedule stores, such as the
   * drawing's page frame and a room's declared and content boxes, so they share
   * the page precision and never carry `-0`.
   *
   * @param vector World vector or point.
   * @returns A new vector on the grid.
   */
  export function roundAutoMovieDrawingVector(
    vector: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return {
      x: roundAutoMovieDrawingScalar(vector.x),
      y: roundAutoMovieDrawingScalar(vector.y),
      z: roundAutoMovieDrawingScalar(vector.z),
    };
  }
  /**
   * Section every included logical space's convex cells on a cut view's plane.
   *
   * Each cell the plane passes through becomes one region with its page polygon
   * on the grid, its area and its finish, sorted by space and cell. A space's
   * finish is the one surface material every element realizing a boundary of
   * that space agrees on, or `null` when they disagree or name none, because a
   * finish plan that picked one wall's material would read as a specification.
   *
   * What cannot be sectioned is counted for the caller's gaps instead of drawn:
   * a space stated as a closed shell (`shelled`, since only half-space cells
   * are cut), a cell its half-spaces leave unbounded (`unbounded`), and the ids
   * of included spaces declaring a faceted volume (`faceted`, sorted), whose
   * regions are drawn but stand for a curved region.
   *
   * @param props.environment The validated design.
   * @param props.frame The cut view's page basis.
   * @param props.design Index of `environment`.
   * @param props.spaces Spaces the view includes, or `null` for every space.
   * @returns The regions and the counts and ids behind the section gaps.
   */
  export function sectionAutoMovieDrawingSpaces(
    props: IAutoMovieSectionDrawingSpaces.IProps,
  ): IAutoMovieSectionDrawingSpaces.IResult {
    const { environment, frame, design, spaces } = props;
    const finishes: Map<string, string | null> = spaceFinishes(
      environment,
      design,
    );
    const regions: IAutoMovieDrawingRegion[] = [];
    const faceted: string[] = [];
    let shelled: number = 0;
    let unbounded: number = 0;
    for (const space of environment.spaces) {
      if (spaces !== null && !spaces.has(space.id)) continue;
      if (space.fidelity === "faceted") faceted.push(space.id);
      if (space.shell !== undefined) {
        ++shelled;
        continue;
      }
      for (const cell of space.cells) {
        const section: ISectionDrawingSpacesSection = autoMovieDrawingCellSection(
          frame,
          cell.planes,
        );
        if (section.bounded === false) {
          ++unbounded;
          continue;
        }
        if (section.polygon.length < 3) continue;
        const polygon: IAutoMovieDrawingPoint[] =
          section.polygon.map(roundAutoMovieDrawingPoint);
        regions.push({
          space: space.id,
          cell: cell.id,
          kind: space.kind,
          polygon,
          area: roundAutoMovieDrawingScalar(
            autoMovieDrawingPolygonArea(polygon),
          ),
          finish: finishes.get(space.id) ?? null,
        });
      }
    }
    regions.sort(
      (left: IAutoMovieDrawingRegion, right: IAutoMovieDrawingRegion): number =>
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.space, right.space) ||
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.cell, right.cell),
    );
    return {
      regions,
      faceted: faceted.sort(
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
      ),
      shelled,
      unbounded,
    };
  }
  /**
   * Move every triangle of a list by one column-major affine matrix, usually an
   * element's world matrix.
   *
   * Corner order is kept, so the winding the silhouette pass reads survives
   * whenever the matrix preserves orientation. A mirroring matrix, one with a
   * negative determinant from an odd number of negative scale axes, reverses
   * the apparent facing of every triangle, and the drafter does not
   * compensate.
   *
   * @param matrix Column-major affine matrix of sixteen numbers.
   * @param triangles Triangles in the matrix's source frame.
   * @returns New triangles in the matrix's target frame, in input order.
   */
  export function transformAutoMovieDrawingTriangles(
    matrix: readonly number[],
    triangles: readonly IAutoMovieDrawingTriangle[],
  ): IAutoMovieDrawingTriangle[] {
    return triangles.map(
      (triangle: IAutoMovieDrawingTriangle): IAutoMovieDrawingTriangle => ({
        a: AutoMovieEngineMatrix4.transformPoint(matrix, triangle.a),
        b: AutoMovieEngineMatrix4.transformPoint(matrix, triangle.b),
        c: AutoMovieEngineMatrix4.transformPoint(matrix, triangle.c),
      }),
    );
  }
  /**
   * Ear-clip one simple planar polygon into triangle index triples.
   *
   * Each pass clips the best-scoring remaining corner: a reflex or straight
   * corner scores below a convex corner whose triangle still covers another
   * remaining corner, which scores below a true ear, and among ears the one
   * with the largest turn, the fattest, wins, with ties going to the earliest
   * position. Scoring rather than searching for an ear means some corner is
   * always best, so every pass makes progress.
   *
   * Throws an `Error` for fewer than three corners, and with the
   * {@link AutoMovieEnginePlanarRegion.failure} message for a ring that is not
   * one unambiguous region, because a triangle of undefined or crossing corners
   * would put a face of nothing into a drawing.
   *
   * The ring is walked counter-clockwise whichever way it was authored, so a
   * clockwise outline triangulates as its own region rather than clipping its
   * reflex corners as ears.
   *
   * @param polygon Simple ring in a planar frame, either winding.
   * @returns `n - 2` triples of indices into `polygon`, each wound
   *   counter-clockwise.
   */
  export function triangulateAutoMoviePolygon(
    polygon: readonly IAutoMoviePlanarPoint[],
  ): Array<[number, number, number]> {
    if (polygon.length < 3)
      throw new Error(
        `a polygon needs at least 3 corners to triangulate, but had ${polygon.length}`,
      );
    const failure: string | null = AutoMovieEnginePlanarRegion.failure({
      outer: polygon,
    });
    if (failure !== null) throw new Error(failure);
    // Walked counter-clockwise whatever the authored winding, because the turn
    // test reads a positive turn as convex.
    const ring: number[] = polygon.map(
      (_: IAutoMoviePlanarPoint, index: number): number => index,
    );
    if (AutoMovieEnginePlanarArea.measureDoubled(polygon) < 0) ring.reverse();
    const turns: number[] = ring.map((_: number, index: number): number =>
      turnAt(polygon, ring, index),
    );
    const covers: number[] = ring.map((_: number, index: number): number =>
      coverAt(polygon, ring, index),
    );
    const triangles: Array<[number, number, number]> = [];
    while (ring.length > 3) {
      const size: number = ring.length;
      let pick: number = 0;
      let best: number = score(turns[0]!, covers[0]!);
      for (let index: number = 1; index < size; ++index) {
        const candidate: number = score(turns[index]!, covers[index]!);
        if (candidate > best) {
          best = candidate;
          pick = index;
        }
      }
      const previous: number = (pick + size - 1) % size;
      const next: number = (pick + 1) % size;
      triangles.push([ring[previous]!, ring[pick]!, ring[next]!]);
      // The clipped corner leaves every triangle that counted it. Only the two
      // neighbours' triangles change shape, so only they are recounted below.
      const clipped: IAutoMoviePlanarPoint = polygon[ring[pick]!]!;
      for (let index: number = 0; index < size; ++index) {
        if (index === pick || index === previous || index === next) continue;
        if (inTriangle(clipped, ...cornerTriangle(polygon, ring, index)))
          --covers[index];
      }
      ring.splice(pick, 1);
      turns.splice(pick, 1);
      covers.splice(pick, 1);
      for (const neighbour of [
        pick === 0 ? ring.length - 1 : pick - 1,
        pick % ring.length,
      ]) {
        turns[neighbour] = turnAt(polygon, ring, neighbour);
        covers[neighbour] = coverAt(polygon, ring, neighbour);
      }
    }
    triangles.push([ring[0]!, ring[1]!, ring[2]!]);
    return triangles;
  }
}

type ReadDrawingTriangles = () => readonly IAutoMovieDrawingTriangle[];

function visibleOpenings(
  environment: IAutoMovieBuiltEnvironment,
  spaces: ReadonlySet<string> | null,
): readonly IAutoMovieBuiltOpening[] {
  if (spaces === null) return environment.openings;
  const boundaries = new Set(
    environment.boundaries
      .filter((boundary) => boundary.spaces.some((space) => spaces.has(space)))
      .map((boundary) => boundary.id),
  );
  return environment.openings.filter((opening) =>
    boundaries.has(opening.boundary),
  );
}

function openingFillElements(openings: readonly IAutoMovieBuiltOpening[]): string[] {
  return openings.flatMap((opening): string[] =>
    opening.profile === undefined && opening.fill !== null ? [opening.fill] : [],
  );
}

function drawingPartDemand(
  environment: IAutoMovieBuiltEnvironment,
  wholeElements: readonly string[],
  features: readonly IAutoMovieDrawingFeature[],
): (model: IAutoMovieModel, part: IAutoMovieModelPart) => boolean {
  const modelsByElement = new Map<string, string | null>();
  for (const element of environment.elements)
    if (!modelsByElement.has(element.id)) modelsByElement.set(element.id, element.model);
  const whole = new Set(wholeElements.map((id) => modelsByElement.get(id)));
  const parts = new Map<string, Set<string>>();
  for (const feature of features) {
    if (feature.kind === "axis") continue;
    const model = modelsByElement.get(feature.element);
    if (model === null || model === undefined) continue;
    if (feature.part === null) whole.add(model);
    else {
      const own = parts.get(model);
      if (own === undefined) parts.set(model, new Set([feature.part]));
      else own.add(feature.part);
    }
  }
  return (model, part): boolean => whole.has(model.id) || parts.get(model.id)?.has(part.id) === true;
}

function elementOf(
  design: IAutoMovieDrawingDesignIndex,
  id: string,
): IAutoMovieBuiltElement | undefined {
  return design.elements.find(
    (element: IAutoMovieBuiltElement): boolean => element.id === id,
  );
}

function modelOf(
  design: IAutoMovieDrawingDesignIndex,
  id: string,
): IAutoMovieModel | undefined {
  return design.models.find(
    (model: IAutoMovieModel): boolean => model.id === id,
  );
}

function boundaryOf(
  design: IAutoMovieDrawingDesignIndex,
  id: string,
): IAutoMovieBuiltBoundary | undefined {
  return design.boundaries.find(
    (boundary: IAutoMovieBuiltBoundary): boolean => boundary.id === id,
  );
}

/* Read the fill only when no authored profile answers the extent. */
function openingNominalExtent(
  design: IAutoMovieDrawingDesignIndex,
  opening: IAutoMovieBuiltOpening,
  readFill: () => IAutoMovieBuiltElement | undefined,
): IAutoMovieOpeningNominalExtent.IResult {
  if (opening.profile !== undefined)
    return {
      basis: "profile",
      ...AutoMovieEngineDrawing.autoMovieOpeningExtent(opening.profile),
    };
  const element: IAutoMovieBuiltElement | undefined = readFill();
  const model: IAutoMovieModel | undefined =
    element === undefined || element.model === null
      ? undefined
      : modelOf(design, element.model);
  if (element === undefined || model === undefined) return null;
  const corners: IAutoMovieVector3[] = AutoMovieEngineDrawing.autoMovieDrawingElementTriangles(
    design,
    element,
    model,
  ).flatMap((triangle: IAutoMovieDrawingTriangle): IAutoMovieVector3[] => [
    triangle.a,
    triangle.b,
    triangle.c,
  ]);
  if (corners.length === 0) return null;
  return {
    basis: "fill",
    ...AutoMovieEngineDrawing.autoMovieOpeningFillExtent(corners),
  };
}

/*
 * Keep the part of a convex page polygon where `a x + b y <= c`.
 */
function clipHalfPlane(
  polygon: readonly IAutoMovieDrawingPoint[],
  a: number,
  b: number,
  c: number,
): IAutoMovieDrawingPoint[] {
  const out: IAutoMovieDrawingPoint[] = [];
  for (let index: number = 0; index < polygon.length; ++index) {
    const current: IAutoMovieDrawingPoint = polygon[index]!;
    const next: IAutoMovieDrawingPoint = polygon[(index + 1) % polygon.length]!;
    const dCurrent: number = a * current.x + b * current.y - c;
    const dNext: number = a * next.x + b * next.y - c;
    if (dCurrent <= 0) out.push(current);
    if (dCurrent * dNext < 0) {
      const t: number = dCurrent / (dCurrent - dNext);
      out.push({
        x: current.x + (next.x - current.x) * t,
        y: current.y + (next.y - current.y) * t,
      });
    }
  }
  return out;
}

/*
 * Two unit axes spanning the plane whose unit normal is given.
 */
function faceBasis(normal: IAutoMovieVector3): IFaceBasisResult {
  const seed: IAutoMovieVector3 =
    Math.abs(normal.x) < 0.9
      ? AutoMovieEngineVector3.create(1, 0, 0)
      : AutoMovieEngineVector3.create(0, 1, 0);
  const right: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(seed, normal),
  );
  return { right, up: AutoMovieEngineVector3.cross(normal, right) };
}

/*
 * The one point three planes share, or `null` when two are parallel.
 */
function intersectPlanes(
  first: IUnitPlane,
  second: IUnitPlane,
  third: IUnitPlane,
): IAutoMovieVector3 | null {
  const cross23: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    second.normal,
    third.normal,
  );
  const determinant: number = AutoMovieEngineVector3.dot(first.normal, cross23);
  if (Math.abs(determinant) <= SINGULAR_DETERMINANT) return null;
  const cross31: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    third.normal,
    first.normal,
  );
  const cross12: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    first.normal,
    second.normal,
  );
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(cross23, first.offset),
        AutoMovieEngineVector3.scale(cross31, second.offset),
      ),
      AutoMovieEngineVector3.scale(cross12, third.offset),
    ),
    1 / determinant,
  );
}

/*
 * A half-space restated with a unit normal, so its offset is a distance.
 */
interface IUnitPlane {
  normal: IAutoMovieVector3;
  offset: number;
}

interface IDrawingCellVolumeBasis {
  right: IAutoMovieVector3;
  up: IAutoMovieVector3;
}

interface IFaceBasisResult {
  right: IAutoMovieVector3;
  up: IAutoMovieVector3;
}

/*
 * Every page point the drawing places, without building an array.
 */
function* placedPoints(
  drawing: Pick<
    IAutoMovieDrawing,
    "lines" | "regions" | "openings" | "dimensions" | "annotations"
  >,
): Generator<IAutoMovieDrawingPoint, void, undefined> {
  for (const line of drawing.lines) {
    yield line.from;
    yield line.to;
  }
  for (const region of drawing.regions) yield* region.polygon;
  for (const mark of drawing.openings) yield* mark.polygon;
  for (const dimension of drawing.dimensions)
    if (dimension.status === "resolved") {
      yield dimension.from!;
      yield dimension.to!;
    }
  for (const annotation of drawing.annotations)
    if (annotation.status === "resolved") yield annotation.at!;
}

/*
 * Throw unless `value` is `null` or a number at or above zero.
 */
function requireOptionalDepth(value: number | null, label: string): void {
  if (value !== null && value < 0)
    throw new Error(
      `${label} must be null or at or above zero, but was ${value}`,
    );
}

interface IDrawingOpeningMarkExtent {
  basis: "profile" | "fill";
  width: number;
  height: number;
}

/*
 * How many triangles facing toward and away from the viewer share one edge.
 */
interface IEdgeOwners {
  edge: IAutoMovieDrawingEdge;
  front: number;
  back: number;
}

/*
 * The box a cell's half-spaces close, when they are axis-aligned and closed.
 */
function axisAlignedCellBox(
  planes: readonly IAutoMovieHalfSpacePlane[],
): IAutoMovieDrawingScheduleBox | null {
  const min: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  const max: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  for (const plane of planes) {
    const axis: "x" | "y" | "z" | null = alignedAxis(plane.normal);
    if (axis === null) return null;
    const scale: number = plane.normal[axis];
    const value: number = plane.offset / scale;
    if (scale > 0) max[axis] = Math.min(max[axis], value);
    else min[axis] = Math.max(min[axis], value);
  }
  // An axis no plane bounds keeps its unbounded maximum.
  return AXES.every((axis: "x" | "y" | "z"): boolean => max[axis] !== Infinity)
    ? { min, max }
    : null;
}

/*
 * The one axis a normal faces, or `null` when it faces between axes.
 */
function alignedAxis(normal: IAutoMovieVector3): "x" | "y" | "z" | null {
  const facing: ("x" | "y" | "z")[] = AXES.filter(
    (axis: "x" | "y" | "z"): boolean =>
      Math.abs(normal[axis]) > PLANE_AXIS_EPSILON,
  );
  return facing.length === 1 ? facing[0]! : null;
}

/*
 * The rounded bounds of a non-empty point list, folded per axis.
 */
function boxOf(
  points: readonly IAutoMovieVector3[],
): IAutoMovieDrawingScheduleBox {
  const x: { min: number; max: number } = AutoMovieEngineDrawing.autoMovieDrawingRange(
    coordinates(points, "x"),
  );
  const y: { min: number; max: number } = AutoMovieEngineDrawing.autoMovieDrawingRange(
    coordinates(points, "y"),
  );
  const z: { min: number; max: number } = AutoMovieEngineDrawing.autoMovieDrawingRange(
    coordinates(points, "z"),
  );
  return {
    min: AutoMovieEngineDrawing.roundAutoMovieDrawingVector({
      x: x.min,
      y: y.min,
      z: z.min,
    }),
    max: AutoMovieEngineDrawing.roundAutoMovieDrawingVector({
      x: x.max,
      y: y.max,
      z: z.max,
    }),
  };
}

/*
 * One coordinate of every point, without building an array.
 */
function* coordinates(
  points: readonly IAutoMovieVector3[],
  axis: "x" | "y" | "z",
): Generator<number, void, undefined> {
  for (const point of points) yield point[axis];
}

/*
 * One SVG attribute as a name and its unescaped value.
 */
type Attribute = [string, string];

/*
 * One element: indented and self-closing, or an unindented opening tag.
 */
function tag(
  name: string,
  attributes: readonly Attribute[],
  selfClosing: boolean = true,
): string {
  const written: string = attributes
    .map(([key, value]: Attribute): string => `${key}="${xml(value)}"`)
    .join(" ");
  return selfClosing ? `  <${name} ${written} />` : `<${name} ${written}>`;
}

/*
 * Format one page millimetre value to three fixed decimals.
 *
 * Rounding first keeps a value a whisker below zero from printing a sign: it
 * rounds to negative zero, which `toFixed` writes as `0.000`.
 */
function number(value: number): string {
  return (Math.round(value * 1000) / 1000).toFixed(3);
}

/*
 * Escape the five XML special characters.
 */
function xml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface IDrawingToSvgAtResult {
  x: string;
  y: string;
}

interface IDrawingToSvgPlaced {
  x: string;
  y: string;
}

interface IDrawingToSvgFrom {
  x: string;
  y: string;
}

interface IDrawingToSvgFromShape {
  x: string;
  y: string;
}

interface IDrawingToSvgPlacedShape {
  x: string;
  y: string;
}

interface IOpeningExtentBounds {
  min: IAutoMoviePlanarPoint;
  max: IAutoMoviePlanarPoint;
}

/*
 * Extent of the corners along one world axis.
 */
function span(
  corners: readonly IAutoMovieVector3[],
  axis: "x" | "y" | "z",
): number {
  const range: ISpanRange = AutoMovieEngineDrawing.autoMovieDrawingRange(
    axisValues(corners, axis),
  );
  return range.max - range.min;
}

/*
 * One coordinate of every corner, without building an array.
 */
function* axisValues(
  corners: readonly IAutoMovieVector3[],
  axis: "x" | "y" | "z",
): Generator<number, void, undefined> {
  for (const corner of corners) yield corner[axis];
}

interface ISpanRange {
  min: number;
  max: number;
}

/*
 * Check one view list's exact ids with a set, throwing at its first repeat
 * without renaming entries. O(N) expected work/O(N) temporary ids preserve
 * authored order; the set releases on return or throw and neither ids nor a
 * verdict are cached.
 */
function requireUniqueIds(
  view: IAutoMovieDrawingView,
  label: string,
  entries: readonly IRequireUniqueIdsEntry[],
): void {
  const seen: Set<string> = new Set();
  for (const entry of entries) {
    if (seen.has(entry.id))
      throw new Error(
        `drawing view "${view.id}" declares ${label} "${entry.id}" more than once, so it cannot be addressed by its id`,
      );
    seen.add(entry.id);
  }
}

/*
 * Delegate cell sectioning and translate its faceted ids, omitted shells and
 * unbounded-cell counts into caller-owned gaps, returning the actual regions
 * unchanged. The validated design/frame and optional inclusion set are shared
 * with drafting; no shell section or curved correction is invented here.
 *
 * Cost follows the full section owner, including per-cell plane clipping and
 * region sorting; gap additions are constant except formatting faceted ids, and
 * no section data survives except the returned regions/gaps.
 */
function sectionRegions(
  environment: IAutoMovieBuiltEnvironment,
  frame: IAutoMovieDrawingFrame,
  design: IAutoMovieDrawingDesignIndex,
  spaces: ReadonlySet<string> | null,
  gaps: IAutoMovieDrawingGap[],
): IAutoMovieDrawingRegion[] {
  const section: IAutoMovieSectionDrawingSpaces.IResult = AutoMovieEngineDrawing.sectionAutoMovieDrawingSpaces(
    {
      environment,
      frame,
      design,
      spaces,
    },
  );
  if (section.faceted.length !== 0)
    gaps.push({
      // The same subject and word the quantity report uses, so a sheet and a
      // take-off agree about whether a dome was drawn or approximated.
      subject: "curved-space-boundary",
      status: "unsupported",
      reason: `${section.faceted.length} sectioned space(s) (${section.faceted.join(", ")}) declare their stated volume faceted, so the outline drawn for them is the flats they were written as and not the curved region those flats stand for`,
      remedy:
        "read the faceted outline as chords of the region it stands for; a true section needs a curved boundary primitive this record does not carry",
    });
  if (section.shelled !== 0)
    gaps.push({
      // `unsupported`: the shell is exactly the region, and what is missing is
      // plane-versus-shell sectioning, which this drafter does not perform.
      subject: "shelled-space-section",
      status: "unsupported",
      reason: `${section.shelled} logical space(s) state their volume as a closed boundary shell, which this drafter cannot section: only half-space cells are cut, so those spaces contribute no region to the sheet`,
      remedy:
        "state the space as convex cells to have it sectioned, or read its extent from the shell itself until plane-versus-shell sectioning exists",
    });
  if (section.unbounded !== 0)
    gaps.push({
      // `not-run`, as in the quantity report: sectioning exists, and what is
      // missing is a cell closed enough to run it on.
      subject: "unbounded-space-cell",
      status: "not-run",
      reason: `${section.unbounded} logical cell(s) are not bounded by their own half-spaces, so their cross-section has no finite outline`,
      remedy:
        "close each cell with enough half-spaces to bound it, or split the region into bounded cells",
    });
  return section.regions;
}

/*
 * Select openings through any host-boundary space, derive profile/fill/absent
 * marks, and state missing geometry, substituted fill size, chorded arcs and
 * unperformed host subtraction as gaps. The element-kind filter deliberately
 * does not choose openings.
 *
 * One opening walk reuses the design index's staging/tessellation; a few linear
 * basis counts and O(O log O) id sort follow. The returned marks and
 * caller-owned gap sink survive, with no cross-view cache.
 */
function markOpenings(
  visible: readonly IAutoMovieBuiltOpening[],
  frame: IAutoMovieDrawingFrame,
  design: IAutoMovieDrawingDesignIndex,
  gaps: IAutoMovieDrawingGap[],
): IAutoMovieDrawingOpeningMark[] {
  const openings: IAutoMovieDrawingOpeningMark[] = [];
  let arced: number = 0;
  for (const opening of visible) {
    const mark: IAutoMovieDrawingOpeningMark = AutoMovieEngineDrawing.autoMovieDrawingOpeningMark(
      design,
      frame,
      opening,
    );
    openings.push(mark);
    if (mark.basis === "profile" && AutoMovieEngineDrawing.autoMovieOpeningHasArc(opening.profile!)) ++arced;
  }
  function count(basis: IAutoMovieDrawingOpeningMark["basis"]): number {
    return openings.filter(
      (mark: IAutoMovieDrawingOpeningMark): boolean => mark.basis === basis,
    ).length;
  }
  const unproven: number = count("none");
  const substituted: number = count("fill");
  if (unproven !== 0)
    gaps.push({
      subject: "opening-geometry",
      status: "not-run",
      reason: `${unproven} drawn opening(s) carry neither a void of their own on a boundary face nor a filling element with geometry, so nothing in the design says where or how large they are`,
      remedy:
        "give the opening a profile on a boundary that carries a face, or a filling element with geometry",
    });
  if (substituted !== 0)
    gaps.push({
      subject: "opening-profile",
      status: "not-run",
      reason: `${substituted} drawn opening(s) have no void of their own, so their size is the filling element's extent, which is the leaf and not the hole`,
      remedy:
        "author the opening's profile on its host boundary's face, then re-derive",
    });
  if (arced !== 0)
    gaps.push({
      subject: "curved-linework",
      status: "unsupported",
      reason: `${arced} drawn opening(s) have arc edges, which are drafted as chords at a fixed density rather than as true curve segments`,
      remedy:
        "read the chorded outline as linework; the scheduled width and height are the bounding hull the wall kernel cuts, which is tight for an arc on a chord parallel to a face axis",
    });
  if (count("profile") !== 0)
    gaps.push({
      subject: "opening-void-subtraction",
      status: "unsupported",
      reason:
        "an opening's void is drafted as its own outline over its host's linework rather than subtracted from it, so the host reads as unbroken behind the opening",
      remedy:
        "read the opening outline as the void; subtract it from the host once boolean linework exists",
    });
  return openings.sort(
    (
      left: IAutoMovieDrawingOpeningMark,
      right: IAutoMovieDrawingOpeningMark,
    ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.opening, right.opening),
  );
}

/*
 * Resolve both pinned features against the shared current design, propagating
 * the first stale reason with null endpoints/value. Otherwise round page
 * endpoints and measure either raw world distance or distance between those
 * rounded page points, then round the scalar result.
 *
 * Cost is both feature resolutions, which can place/weld/sort model geometry
 * despite shared part tessellation; only one new dimension record escapes and
 * no previous measurement is retained.
 */
function dimensionOf(
  environment: IAutoMovieBuiltEnvironment,
  design: IAutoMovieDrawingDesignIndex,
  frame: IAutoMovieDrawingFrame,
  spec: IAutoMovieDrawingDimensionSpec,
): IAutoMovieDrawingDimension {
  const from: IAutoMovieDrawingFeatureResolution = AutoMovieEngineDrawing.resolveAutoMovieDrawingFeature(
    environment,
    spec.from,
    design,
  );
  const to: IAutoMovieDrawingFeatureResolution = AutoMovieEngineDrawing.resolveAutoMovieDrawingFeature(
    environment,
    spec.to,
    design,
  );
  if (from.status === "stale" || to.status === "stale")
    return {
      id: spec.id,
      measure: spec.measure,
      status: "stale",
      from: null,
      to: null,
      value: null,
      reason: from.status === "stale" ? from.reason : to.reason,
    };
  const pageFrom: IAutoMovieDrawingPoint = AutoMovieEngineDrawing.roundAutoMovieDrawingPoint(
    AutoMovieEngineDrawing.projectAutoMovieDrawingPoint(frame, from.point!),
  );
  const pageTo: IAutoMovieDrawingPoint = AutoMovieEngineDrawing.roundAutoMovieDrawingPoint(
    AutoMovieEngineDrawing.projectAutoMovieDrawingPoint(frame, to.point!),
  );
  return {
    id: spec.id,
    measure: spec.measure,
    status: "resolved",
    from: pageFrom,
    to: pageTo,
    value: AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(
      spec.measure === "world"
        ? AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(to.point!, from.point!),
          )
        : Math.hypot(pageTo.x - pageFrom.x, pageTo.y - pageFrom.y),
    ),
    reason: null,
  };
}

interface IDeriveDrawingDrafted {
  lines: IAutoMovieDrawingLine[];
  unresolvedModels: number;
}

interface IRequireUniqueIdsEntry {
  id: string;
}

/*
 * One scheduled thing, reduced to what decides its row.
 */
interface IOccurrence {
  id: string;
  kind: string;
  model: string | null;
  width: number | null;
  height: number | null;
  basis: IAutoMovieDrawingScheduleRow["basis"];
  place: IAutoMovieDrawingSchedulePlace;
}

/*
 * Count every occurrence represented by unmeasured rows and append that
 * geometry gap beside the subject's fixed undelivered-content gaps, ordered by
 * subject. Row counts preserve grouped populations rather than counting only
 * named prefixes.
 *
 * O(R) row work includes a temporary filtered subset, followed by a fixed-size
 * gap sort. The caller owns the returned gap records and no result is cached.
 */
function scheduleGaps(
  subject: AutoMovieDrawingScheduleSubject,
  rows: readonly IAutoMovieDrawingScheduleRow[],
): IAutoMovieDrawingGap[] {
  const gaps: IAutoMovieDrawingGap[] = [];
  const unmeasured: number = rows
    .filter(
      (row: IAutoMovieDrawingScheduleRow): boolean =>
        row.basis === "unmeasured",
    )
    .reduce(
      (sum: number, row: IAutoMovieDrawingScheduleRow): number =>
        sum + row.count,
      0,
    );
  // Only an opening or a space can be unmeasured: a connector must state its
  // section before the design validates at all.
  if (unmeasured !== 0)
    gaps.push({
      subject: `${subject}-geometry`,
      status: "not-run",
      reason:
        subject === "space"
          ? `${unmeasured} space(s) state no volume this schedule can bound as a box, so their nominal size is absent rather than zero`
          : `${unmeasured} ${subject}(s) have no geometry to measure, so their nominal size is absent rather than zero`,
      remedy:
        subject === "space"
          ? "state the space's volume as axis-aligned cells or as a closed shell; a purely semantic container legitimately has none, and its contents are measured either way"
          : "author the opening's profile on a boundary that carries a face, or give it a filling element with geometry",
    });
  if (subject === "space")
    gaps.push(
      {
        subject: "space-fit-out",
        status: "unsupported",
        reason:
          "finish, furniture, fixture, equipment, light and service terminal are not scheduled subjects yet, so a room row states its identity, extent, contents and relations only",
        remedy:
          "schedule those subjects once the design carries them; do not read an absent finish row as an unfinished room",
      },
      {
        // What encloses a room, as opposed to what stands in it. A boundary's
        // kind is an open label, so the remedy names the query that answers
        // the question instead of scanning kinds for a fixed word.
        subject: "space-enclosure",
        status: "unsupported",
        reason:
          "a room row states what stands in the space and what it connects to, and nothing about the boundaries that enclose it, so a room bounded by nothing reads exactly like a room whose bounding surfaces are owned by its storey",
        remedy:
          "ask `builtEnvironmentSpaceBoundaries` for the boundaries a space is named on and read their kind and realizing elements; do not read an absent enclosure row as an unenclosed room, and do not scan the kind for a fixed word, because it is an open label",
      },
    );
  else if (subject === "opening")
    gaps.push({
      subject: "opening-performance",
      status: "unsupported",
      reason:
        "the design carries no fill operation, hardware, fire rating or acoustic rating, so the schedule reports type, size and count only",
      remedy:
        "author the opening's operable state and rated properties, then re-derive the schedule",
    });
  else
    gaps.push({
      subject: "traversal-performance",
      status: "unsupported",
      reason:
        "a connector's geometry is scheduled, but passability, reachability, route finding and egress performance are a later stage and were not computed",
      remedy:
        "run a traversal analysis once one exists; do not read a scheduled stair as a stair somebody can climb",
    });
  return gaps.sort(
    (left: IAutoMovieDrawingGap, right: IAutoMovieDrawingGap): number =>
      AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(
        left.subject,
        right.subject,
      ),
  );
}

/*
 * Build one occurrence per declared space using its shell/axis-cell box, world
 * Y height and wider X/Z width; unboxable volumes remain null while content
 * bounds and graph relations still resolve. Semantic containers remain schedule
 * members.
 *
 * The content boxes share one placement of the design. Only named contents
 * are capped.
 */
function spaceOccurrences(
  environment: IAutoMovieBuiltEnvironment,
): IOccurrence[] {
  const bounds = AutoMovieEngineBuiltEnvironment.environmentSpacesContentBounds(
    environment,
    environment.spaces.map((space) => space.id),
  );
  return environment.spaces.map((space: IAutoMovieBuiltSpace): IOccurrence => {
    const declared: IAutoMovieDrawingScheduleBox | null =
      AutoMovieEngineDrawing.autoMovieDrawingSpaceBox(space);
    const nodes: string[] = AutoMovieEngineBuiltEnvironment.environmentSpaceNodes(
      environment,
      space.id,
    ).sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    const content: IAutoMovieSubjectBox | null = bounds.get(space.id) ?? null;
    const extent: ISpaceOccurrencesExtent =
      declared === null
        ? { width: null, height: null }
        : AutoMovieEngineDrawing.autoMovieOpeningFillExtent([declared.min, declared.max]);
    return {
      id: space.id,
      kind: space.kind,
      model: null,
      width: extent.width,
      height: extent.height,
      basis: declared === null ? "unmeasured" : "profile",
      place: {
        kind: "space",
        building: AutoMovieEngineBuiltEnvironment.environmentBuildingOfSpace(environment, space.id),
        parent: space.parent,
        declared,
        content:
          content === null
            ? null
            : {
                min: AutoMovieEngineDrawing.roundAutoMovieDrawingVector(content.min),
                max: AutoMovieEngineDrawing.roundAutoMovieDrawingVector(content.max),
              },
        fidelity: AutoMovieEngineBuiltEnvironment.environmentSpaceFidelity(environment, space.id),
        contents: nodes.slice(0, AutoMovieEngineDrawingScheduleMaxMembers),
        omittedContents: Math.max(
          0,
          nodes.length - AutoMovieEngineDrawingScheduleMaxMembers,
        ),
        adjacent: AutoMovieEngineBuiltEnvironment.environmentAdjacentSpaces(environment, space.id).sort(
          AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
        ),
        connectors: AutoMovieEngineBuiltEnvironment.environmentSpaceConnectors(environment, space.id)
          .map((connector: IAutoMovieBuiltConnector): string => connector.id)
          .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
      },
    };
  });
}

/*
 * Prefer the opening's void hull extent, otherwise its placed fill extent,
 * keeping the profile/fill/unmeasured basis and host boundary location.
 * Validated boundary/fill references are premises; this measures nominal world
 * extents rather than leaf-local manufacturing dimensions.
 *
 * One design index shares lookup, staging and part tessellation across the O(O)
 * opening walk; per-occurrence placed geometry remains work, and the index
 * releases with this call while occurrences pass to grouping.
 */
function openingOccurrences(
  environment: IAutoMovieBuiltEnvironment,
): IOccurrence[] {
  const design: IAutoMovieDrawingDesignIndex = AutoMovieEngineDrawing.indexAutoMovieDrawingDesign(
    environment,
    drawingPartDemand(
      environment,
      openingFillElements(environment.openings),
      [],
    ),
  );
  return environment.openings.map(
    (opening: IAutoMovieBuiltEnvironment["openings"][number]): IOccurrence => {
      const element: IAutoMovieBuiltElement | undefined =
        opening.fill === null ? undefined : elementOf(design, opening.fill);
      const extent: IOpeningOccurrencesExtent | null = openingNominalExtent(
        design,
        opening,
        () => element,
      );
      return {
        id: opening.id,
        kind: opening.kind,
        model: element?.model ?? null,
        width: extent?.width ?? null,
        height: extent?.height ?? null,
        basis: extent?.basis ?? "unmeasured",
        place: openingPlace(
          environment,
          boundaryOf(design, opening.boundary)!,
        ),
      };
    },
  );
}

/*
 * Use the admitted constant width/clearHeight pair when present, otherwise
 * minimum sampled section values, rounded onto the drawing grid. This
 * declared-section reading is a nominal size, not a traversal or clearance
 * solve.
 *
 * Scan each connector and its stated sections once, borrowing the design and
 * returning fresh occurrence/place records without a persistent index.
 */
function connectorOccurrences(
  environment: IAutoMovieBuiltEnvironment,
): IOccurrence[] {
  return environment.connectors.map(
    (connector: IAutoMovieBuiltConnector): IOccurrence => {
      // Validation refuses a connector stating neither the constant pair nor
      // the sampled sections, so one of the two is always present.
      const constant: boolean =
        connector.width !== undefined && connector.clearHeight !== undefined;
      return {
        id: connector.id,
        kind: connector.kind,
        model: null,
        width: AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(
          constant
            ? connector.width!
            : AutoMovieEngineDrawing.autoMovieDrawingRange(
                connector.sections!.map(
                  (section: IAutoMovieConnectorSection): number =>
                    section.width,
                ),
              ).min,
        ),
        height: AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(
          constant
            ? connector.clearHeight!
            : AutoMovieEngineDrawing.autoMovieDrawingRange(
                connector.sections!.map(
                  (section: IAutoMovieConnectorSection): number =>
                    section.clearHeight,
                ),
              ).min,
        ),
        basis: "profile",
        place: connectorPlace(environment, connector),
      };
    },
  );
}

/*
 * Sort the validated host boundary's space ids and report its building only
 * when every side belongs to one unit. Sorting costs O(S log S) plus each
 * building query; the returned space list is a copy and no boundary or location
 * is cached.
 */
function openingPlace(
  environment: IAutoMovieBuiltEnvironment,
  boundary: IAutoMovieBuiltBoundary,
): IAutoMovieDrawingOpeningPlace {
  const separates: string[] = [...boundary.spaces].sort(
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
  );
  return {
    kind: "opening",
    building: buildingOfAny(environment, separates),
    boundary: boundary.id,
    separates,
  };
}

/*
 * Where a connector is: every region its declared stops stand in, ends and
 * landings alike, the rule `builtEnvironmentSpaceConnectors` follows from the
 * other direction.
 *
 * Deduplicate from/landing/to space ids and sort them before the
 * shared-building query. Work is stop sorting plus the building lookups; the
 * caller owns the new stop list and place record, with no retained connector
 * state.
 */
function connectorPlace(
  environment: IAutoMovieBuiltEnvironment,
  connector: IAutoMovieBuiltConnector,
): IAutoMovieDrawingConnectorPlace {
  const stops: string[] = [
    ...new Set([
      connector.from,
      ...(connector.landings ?? []).map(
        (landing: IAutoMovieConnectorLanding): string => landing.space,
      ),
      connector.to,
    ]),
  ].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
  return {
    kind: "connector",
    building: buildingOfAny(environment, stops),
    stops,
  };
}

/*
 * The one building unit a set of validated regions belongs to, or `null` when
 * the set is empty or two regions belong to different units: a passage between
 * two buildings belongs to neither alone.
 *
 * Query every space through the architecture owner and collect distinct
 * returned units, so graph membership rather than id spelling decides. Work is
 * the sum of those graph queries with O(S) temporary strings; no result is
 * cached across mutable designs.
 */
function buildingOfAny(
  environment: IAutoMovieBuiltEnvironment,
  spaces: readonly string[],
): string | null {
  const units: Set<string> = new Set(
    spaces.map((space: string): string =>
      AutoMovieEngineBuiltEnvironment.environmentBuildingOfSpace(
        environment,
        space,
      ),
    ),
  );
  return units.size === 1 ? [...units][0]! : null;
}

/*
 * Order two occurrences by what a reader sorts a schedule on, identity last.
 *
 * The identity tiebreak decides the member order within a type row and the
 * order of two alike rooms, so neither depends on declaration order.
 *
 * Compare kind, stringified model, optional width/height, basis and id using
 * shared ordinal text order. Admitted measurements are a premise; this
 * constant-field comparator allocates no retained state and never mutates
 * occurrences.
 */
function compareOccurrences(left: IOccurrence, right: IOccurrence): number {
  return (
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.kind, right.kind) ||
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(String(left.model), String(right.model)) ||
    compareNullable(left.width, right.width) ||
    compareNullable(left.height, right.height) ||
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.basis, right.basis) ||
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.id, right.id)
  );
}

/*
 * Order null before finite measurements, otherwise subtract the numeric values;
 * equal values compare as zero. The admitted finite-size premise keeps sorting
 * meaningful, and this constant-work predicate retains no state.
 */
function compareNullable(left: number | null, right: number | null): number {
  return left === right
    ? 0
    : left === null
      ? -1
      : right === null
        ? 1
        : left - right;
}

interface ISpaceOccurrencesExtent {
  width: number | null;
  height: number | null;
}

interface IOpeningOccurrencesExtent {
  basis: "profile" | "fill";
  width: number;
  height: number;
}

/*
 * One thing the view draws, reduced to what drafting needs to know about it.
 */
interface IDrawable {
  id: string;
  kind: string;
  space: string | null;
  triangles: IAutoMovieDrawingTriangle[];
}

/*
 * An element placed in the world, carrying its own kind and space.
 */
function elementDrawable(
  design: IAutoMovieDrawingDesignIndex,
  element: IAutoMovieBuiltElement,
  model: IAutoMovieModel,
): IDrawable {
  return {
    id: element.id,
    kind: element.kind,
    space: element.space,
    triangles: AutoMovieEngineDrawing.autoMovieDrawingElementTriangles(
      design,
      element,
      model,
    ),
  };
}

/*
 * A face-only boundary's closed slab, carrying its first space.
 */
function boundaryDrawable(boundary: IAutoMovieBuiltBoundary): IDrawable {
  return {
    id: boundary.id,
    kind: boundary.kind,
    space: boundary.spaces[0]!,
    triangles: AutoMovieEngineDrawing.autoMovieBoundaryShellTriangles(
      boundary.face!,
    ),
  };
}

/*
 * Every triangle corner's signed distance from the cut plane.
 */
function* cornerDistances(
  frame: IAutoMovieDrawingFrame,
  triangles: readonly IAutoMovieDrawingTriangle[],
): Generator<number, void, undefined> {
  for (const triangle of triangles) {
    yield AutoMovieEngineDrawing.autoMovieDrawingPlaneDistance(
      frame,
      triangle.a,
    );
    yield AutoMovieEngineDrawing.autoMovieDrawingPlaneDistance(
      frame,
      triangle.b,
    );
    yield AutoMovieEngineDrawing.autoMovieDrawingPlaneDistance(
      frame,
      triangle.c,
    );
  }
}

/*
 * Draft a drawable's silhouette in one role, clipped unless it is overhead.
 */
function draftSilhouette(
  lines: IAutoMovieDrawingLine[],
  drawable: IDrawable,
  role: AutoMovieDrawingRole,
  frame: IAutoMovieDrawingFrame,
  cut: boolean,
): void {
  const kept: readonly IAutoMovieDrawingTriangle[] =
    cut && role !== "overhead"
      ? AutoMovieEngineDrawing.clipAutoMovieDrawingTriangles(
          frame,
          drawable.triangles,
        )
      : drawable.triangles;
  for (const edge of AutoMovieEngineDrawing.autoMovieDrawingSilhouetteEdges(
    frame,
    kept,
  )) {
    // A silhouette edge in the cut plane is the boundary the clip created,
    // which the cut linework already draws.
    if (cut && onPlane(frame, edge.from) && onPlane(frame, edge.to)) continue;
    draftEdge(lines, drawable, role, frame, edge);
  }
}

/*
 * Whether a world point lies on the cut plane within tolerance.
 */
function onPlane(
  frame: IAutoMovieDrawingFrame,
  point: IAutoMovieVector3,
): boolean {
  return (
    Math.abs(AutoMovieEngineDrawing.autoMovieDrawingPlaneDistance(frame, point)) <=
    AutoMovieEngineDrawingEpsilon
  );
}

/*
 * Project, round and orient one edge, dropping it when it has no length.
 */
function draftEdge(
  lines: IAutoMovieDrawingLine[],
  drawable: IDrawable,
  role: AutoMovieDrawingRole,
  frame: IAutoMovieDrawingFrame,
  edge: IAutoMovieDrawingEdge,
): void {
  const from: IAutoMovieDrawingPoint = AutoMovieEngineDrawing.roundAutoMovieDrawingPoint(
    AutoMovieEngineDrawing.projectAutoMovieDrawingPoint(frame, edge.from),
  );
  const to: IAutoMovieDrawingPoint = AutoMovieEngineDrawing.roundAutoMovieDrawingPoint(
    AutoMovieEngineDrawing.projectAutoMovieDrawingPoint(frame, edge.to),
  );
  if (from.x === to.x && from.y === to.y) return;
  const forward: boolean = comparePoints(from, to) <= 0;
  lines.push({
    owner: drawable.id,
    space: drawable.space,
    layer: drawable.kind,
    role,
    from: forward ? from : to,
    to: forward ? to : from,
  });
}

/*
 * Order two page points by x, then y.
 */
function comparePoints(
  left: IAutoMovieDrawingPoint,
  right: IAutoMovieDrawingPoint,
): number {
  return left.x - right.x || left.y - right.y;
}

/*
 * The identity of one stroke: its role, layer, owner and oriented points.
 */
function lineKey(line: IAutoMovieDrawingLine): string {
  return JSON.stringify([
    line.role,
    line.layer,
    line.owner,
    line.from.x,
    line.from.y,
    line.to.x,
    line.to.y,
  ]);
}

/*
 * Canonical stroke order: role precedence, layer, owner, then points.
 */
function compareLines(
  left: IAutoMovieDrawingLine,
  right: IAutoMovieDrawingLine,
): number {
  return (
    AutoMovieEngineDrawingRoles.indexOf(left.role) -
      AutoMovieEngineDrawingRoles.indexOf(right.role) ||
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.layer, right.layer) ||
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.owner, right.owner) ||
    comparePoints(left.from, right.from) ||
    comparePoints(left.to, right.to)
  );
}

interface IDraftDrawingLinesDistance {
  min: number;
  max: number;
}

/*
 * Turn one subject's owner tally into its bounded finding.
 *
 * Owners are ordered by rounded value descending, then by id. The total is
 * summed over every owner before the bound is applied, so naming fewer owners
 * never changes the number somebody orders against, and the omitted count and
 * value let a reader reconcile the two.
 *
 * The bound is already admitted and owner values are borrowed; totals sum
 * individually rounded owner values, not raw measurements. Sorting and both
 * slices use O(O log O) time/O(O) temporary space for O owners; the returned
 * prefix belongs to the report and nothing is cached. The space-volume subject
 * is always labelled approximate, including shell-only inputs.
 */
function finding(
  subject: AutoMovieQuantitySubject,
  owners: ReadonlyMap<string, number>,
  bound: number,
): IAutoMovieQuantityFinding {
  const ordered: IAutoMovieQuantityContributor[] = [...owners.entries()]
    .map(
      ([owner, value]: [string, number]): IAutoMovieQuantityContributor => ({
        owner,
        value: AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(value),
      }),
    )
    .sort(
      (
        left: IAutoMovieQuantityContributor,
        right: IAutoMovieQuantityContributor,
      ): number =>
        right.value - left.value || AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.owner, right.owner),
    );
  const omitted: IAutoMovieQuantityContributor[] = ordered.slice(bound);
  const basis: AutoMovieQuantityBasis =
    subject === "space-volume" ? "approximate" : "exact";
  return {
    subject,
    unit: UNITS[subject],
    total: AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(sum(ordered)),
    owners: ordered.length,
    basis,
    approximation:
      basis === "approximate"
        ? AutoMovieEngineQuantityCellUnionApproximation
        : null,
    contributors: ordered.slice(0, bound),
    omittedOwners: omitted.length,
    omittedValue: AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(sum(omitted)),
  };
}

/*
 * Fold every contributor's already-rounded value in list order, preserving the
 * same accounting for total and omitted suffix. O(N) binary64 summation uses
 * constant extra storage and can round or overflow; no list or sum is retained
 * between findings.
 */
function sum(entries: readonly IAutoMovieQuantityContributor[]): number {
  return entries.reduce(
    (total: number, entry: IAutoMovieQuantityContributor): number =>
      total + entry.value,
    0,
  );
}

/*
 * A world point with its grid coordinates and welding key.
 */
function weld(point: IAutoMovieVector3): IWelded {
  const x: number = AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(point.x);
  const y: number = AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(point.y);
  const z: number = AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(point.z);
  return { point, key: `${x},${y},${z}`, x, y, z };
}

/*
 * The element's world vertices, welded and in one canonical order.
 *
 * Sorted numerically on the grid rather than left in emission order, so the
 * index a target stores means the same corner after the model's parts are
 * reordered; numeric rather than textual so `10` does not sort before `2`.
 */
function canonicalVertices(
  triangles: readonly IAutoMovieDrawingTriangle[],
): IWelded[] {
  const unique: Map<string, IWelded> = new Map();
  for (const triangle of triangles)
    for (const corner of [triangle.a, triangle.b, triangle.c]) {
      const welded: IWelded = weld(corner);
      unique.set(welded.key, welded);
    }
  return [...unique.values()].sort(resolveAutoMovieDrawingFeatureComparePoints);
}

/*
 * The element's welded undirected edges, in one canonical order.
 */
function canonicalEdges(
  triangles: readonly IAutoMovieDrawingTriangle[],
): IWeldedEdge[] {
  const unique: Map<string, IWeldedEdge> = new Map();
  for (const triangle of triangles) {
    const corners: IWelded[] = [
      weld(triangle.a),
      weld(triangle.b),
      weld(triangle.c),
    ];
    for (let index: number = 0; index < 3; ++index) {
      const from: IWelded = corners[index]!;
      const to: IWelded = corners[(index + 1) % 3]!;
      const forward: number = resolveAutoMovieDrawingFeatureComparePoints(
        from,
        to,
      );
      if (forward === 0) continue;
      const ordered: IWeldedEdge =
        forward < 0 ? { from, to } : { from: to, to: from };
      unique.set(`${ordered.from.key}|${ordered.to.key}`, ordered);
    }
  }
  return [...unique.values()].sort(
    (left: IWeldedEdge, right: IWeldedEdge): number =>
      resolveAutoMovieDrawingFeatureComparePoints(left.from, right.from) || resolveAutoMovieDrawingFeatureComparePoints(left.to, right.to),
  );
}

/*
 * Order two welded points by grid x, then y, then z.
 */
function resolveAutoMovieDrawingFeatureComparePoints(left: IWelded, right: IWelded): number {
  return left.x - right.x || left.y - right.y || left.z - right.z;
}

/*
 * A stale result when the count changed or the index is out of range.
 */
function check(
  feature: IAutoMovieDrawingFeature,
  features: readonly unknown[],
  element: string,
  label: string,
): IAutoMovieDrawingFeatureResolution | null {
  const count: number = features.length;
  if (feature.count !== null && feature.count !== count)
    return stale(
      `element "${element}" now has ${count} ${label} features, but the target was authored against ${feature.count}`,
      count,
    );
  // A fractional, negative or past-the-end index names no feature.
  if (features[feature.index] === undefined)
    return stale(
      `element "${element}" ${label} index ${feature.index} is outside its ${count} ${label} features`,
      count,
    );
  return null;
}

/*
 * A stale resolution carrying its reason and the current feature count.
 */
function stale(
  reason: string,
  count: number = 0,
): IAutoMovieDrawingFeatureResolution {
  return {
    status: "stale",
    point: null,
    direction: null,
    count,
    reason,
  };
}

/*
 * A world point with its coordinates on the drawing grid, for ordering.
 */
interface IWelded {
  point: IAutoMovieVector3;
  key: string;
  x: number;
  y: number;
  z: number;
}

/*
 * A welded undirected edge, oriented from its smaller corner.
 */
interface IWeldedEdge {
  from: IWelded;
  to: IWelded;
}

/*
 * Each space's agreed finish, or `null` where its boundaries disagree.
 */
function spaceFinishes(
  environment: IAutoMovieBuiltEnvironment,
  design: IAutoMovieDrawingDesignIndex,
): Map<string, string | null> {
  const materials: Map<string, Set<string>> = new Map();
  for (const boundary of environment.boundaries)
    for (const id of boundary.elements) {
      const element: IAutoMovieBuiltElement = elementOf(design, id)!;
      const model: IAutoMovieModel | undefined =
        element.model === null ? undefined : modelOf(design, element.model);
      if (model === undefined) continue;
      for (const part of model.parts) {
        if (part.material === null) continue;
        for (const space of boundary.spaces) {
          let set: Set<string> | undefined = materials.get(space);
          if (set === undefined) {
            set = new Set();
            materials.set(space, set);
          }
          set.add(part.material);
        }
      }
    }
  const finishes: Map<string, string | null> = new Map();
  for (const [space, set] of materials)
    finishes.set(space, set.size === 1 ? [...set][0]! : null);
  return finishes;
}

interface ISectionDrawingSpacesSection {
  polygon: IAutoMovieDrawingPoint[];
  bounded: boolean;
}

/*
 * Rank a corner: `-1` reflex or straight, `0` covered, else its turn.
 */
function score(turn: number, cover: number): number {
  return turn <= 0 ? -1 : cover > 0 ? 0 : turn;
}

/*
 * The corner at ring position `index` with its two ring neighbours.
 */
function cornerTriangle(
  polygon: readonly IAutoMoviePlanarPoint[],
  ring: readonly number[],
  index: number,
): [IAutoMoviePlanarPoint, IAutoMoviePlanarPoint, IAutoMoviePlanarPoint] {
  return [
    polygon[ring[(index + ring.length - 1) % ring.length]!]!,
    polygon[ring[index]!]!,
    polygon[ring[(index + 1) % ring.length]!]!,
  ];
}

/*
 * Twice the signed area of a corner's triangle; positive when convex.
 */
function turnAt(
  polygon: readonly IAutoMoviePlanarPoint[],
  ring: readonly number[],
  index: number,
): number {
  const [previous, corner, next] = cornerTriangle(polygon, ring, index);
  return (
    (corner.x - previous.x) * (next.y - previous.y) -
    (corner.y - previous.y) * (next.x - previous.x)
  );
}

/*
 * How many other ring corners lie in or on a corner's triangle.
 */
function coverAt(
  polygon: readonly IAutoMoviePlanarPoint[],
  ring: readonly number[],
  index: number,
): number {
  const triangle: [
    IAutoMoviePlanarPoint,
    IAutoMoviePlanarPoint,
    IAutoMoviePlanarPoint,
  ] = cornerTriangle(polygon, ring, index);
  const size: number = ring.length;
  let count: number = 0;
  for (let other: number = 0; other < size; ++other) {
    if (
      other === index ||
      other === (index + size - 1) % size ||
      other === (index + 1) % size
    )
      continue;
    if (inTriangle(polygon[ring[other]!]!, ...triangle)) ++count;
  }
  return count;
}

/*
 * Whether `point` lies in or on the counter-clockwise triangle `abc`.
 */
function inTriangle(
  point: IAutoMoviePlanarPoint,
  a: IAutoMoviePlanarPoint,
  b: IAutoMoviePlanarPoint,
  c: IAutoMoviePlanarPoint,
): boolean {
  function side(
    from: IAutoMoviePlanarPoint,
    to: IAutoMoviePlanarPoint,
  ): number {
    return (
      (to.x - from.x) * (point.y - from.y) -
      (to.y - from.y) * (point.x - from.x)
    );
  }
  return side(a, b) >= 0 && side(b, c) >= 0 && side(c, a) >= 0;
}

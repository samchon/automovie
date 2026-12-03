import {
  type AutoMovieVector2Tuple,
  type IAutoMovieAdmitBicubicAtlas,
  type IAutoMovieBicubicAtlasGeometry,
  type IAutoMovieBicubicAtlasTessellation64,
  type IAutoMovieBinary64Dyadic,
  type IAutoMovieBuildWall,
  type IAutoMovieClosestSegmentPoints,
  type IAutoMovieCreateEllipticLoftAtlas,
  type IAutoMovieCreateMeshDepthSampler,
  type IAutoMovieCreateSupportSectionQuery,
  type IAutoMovieDisplaceSurface,
  type IAutoMovieEllipticLoft,
  type IAutoMovieEvaluateSupportSection,
  type IAutoMovieExtrudeProfile,
  type IAutoMovieFeatureEdgeDistance,
  type IAutoMovieFitSubdivisionDomain,
  type IAutoMovieFitSubdivisionRegions,
  type IAutoMovieFootprint,
  type IAutoMovieFormCheck,
  type IAutoMovieFormExpectation,
  type IAutoMovieGeometry,
  type IAutoMovieHeightRule,
  type IAutoMovieIntegrateRadialField,
  type IAutoMovieJacobianCofactor,
  type IAutoMovieLimitSubdivisionLevel,
  type IAutoMovieLimitSubdivisionRing,
  type IAutoMovieMark,
  type IAutoMovieMarkMeshClearance,
  type IAutoMovieMeasureFeatureEdges,
  type IAutoMovieMeasureMeshClearance,
  type IAutoMovieMeasureMeshDefects,
  type IAutoMovieMeasureModelContacts,
  type IAutoMovieMeasureModelCrossings,
  type IAutoMovieMesh,
  type IAutoMovieMeshAssembly,
  type IAutoMovieMeshAttachmentCap,
  type IAutoMovieMeshClearanceWitness,
  type IAutoMovieMeshCrossing,
  type IAutoMovieMeshDefect,
  type IAutoMovieMeshDeformationField,
  type IAutoMovieMeshDeformationInfluence,
  type IAutoMovieMeshGroup,
  type IAutoMovieMeshPart,
  type IAutoMovieMeshPhysicalSource,
  type IAutoMovieMeshPhysicalVertices,
  type IAutoMovieMeshPiece,
  type IAutoMovieMeshQueryHierarchy,
  type IAutoMovieMeshRayCaster,
  type IAutoMovieMeshRayHit,
  type IAutoMovieMeshRayQueryOptions,
  type IAutoMovieMeshSeparationAttachment,
  type IAutoMovieMeshSeparationOptions,
  type IAutoMovieMeshSeparationQuery,
  type IAutoMovieMeshSeparationResult,
  type IAutoMovieMeshSeparationVerdict,
  type IAutoMovieMeshTarget,
  type IAutoMovieMeshTopology,
  type IAutoMovieMeshTransform,
  type IAutoMovieMeshWinding,
  type IAutoMovieMinimizeMeshClearance,
  type IAutoMovieModel,
  type IAutoMovieModelContact,
  type IAutoMovieModelCrossing,
  type IAutoMovieModelPart,
  type IAutoMoviePhysicalHullFaces,
  type IAutoMoviePlanarPoint,
  type IAutoMoviePreparedSurfaceFrame,
  type IAutoMoviePrimitiveShape,
  type IAutoMovieProfilePoint,
  type IAutoMovieProjectionIntervals,
  type IAutoMovieQuadraticRow,
  type IAutoMovieQuaternion,
  type IAutoMovieRealizeBicubicAtlas64,
  type IAutoMovieRealizeGeometry,
  type IAutoMovieRefineSubdivisionPoints,
  type IAutoMovieRefineSubdivisionUvs,
  type IAutoMovieRevolveProfile,
  type IAutoMovieSelectTriangleRegion,
  type IAutoMovieSignedMeshQueryHit,
  type IAutoMovieSignedMeshQueryOptions,
  type IAutoMovieSolveQuadraticProgram,
  type IAutoMovieSpatialQueryEntry,
  type IAutoMovieSubdivideSurface,
  type IAutoMovieSubdivisionCage,
  type IAutoMovieSubdivisionCrease,
  type IAutoMovieSubdivisionLevel,
  type IAutoMovieSubdivisionParameter,
  type IAutoMovieSubdivisionRing,
  type IAutoMovieSubdivisionRingEigenbasis,
  type IAutoMovieSubdivisionStencil,
  type IAutoMovieSubdivisionSurface,
  type IAutoMovieSubdivisionTopology,
  type IAutoMovieSubdivisionVertexMask,
  type IAutoMovieSubjectBox,
  type IAutoMovieSurface,
  type IAutoMovieSurfaceFrame,
  type IAutoMovieSweepFrame,
  type IAutoMovieTessellation,
  type IAutoMovieTriangleAttachmentContactBound,
  type IAutoMovieVector3,
  type IAutoMovieWallOpening,
  type IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import { AutoMovieEngineMeshWeldGrid } from "../constants/AutoMovieEngineMeshWeldGrid";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { solveClosestSegmentParameters } from "../math/internal/solveClosestSegmentParameters";
import { AutoMovieEngineModel } from "../model/AutoMovieEngineModel";
import { AutoMovieEnginePhysicalHullFaces } from "../physics/AutoMovieEnginePhysicalHullFaces";
import { AutoMovieEngineSpace } from "../space";
import { readSurfaceGround } from "../space/internal/readSurfaceGround";
import { AutoMovieEngineConstruction } from "./AutoMovieEngineConstruction";
import { AutoMovieEngineCurve } from "./AutoMovieEngineCurve";
import { AutoMovieEngineCurveMath64 } from "./AutoMovieEngineCurveMath64";
import { AutoMovieEngineMeshCrossingQuery } from "./AutoMovieEngineMeshCrossingQuery";
import { AutoMovieEnginePlanarArea } from "./AutoMovieEnginePlanarArea";
import { AutoMovieEnginePlanarEpsilon } from "./AutoMovieEnginePlanarEpsilon";
import { AutoMovieEnginePrimitiveRadialSegments } from "./AutoMovieEnginePrimitiveRadialSegments";
import { AutoMovieEnginePrimitiveSphereRings } from "./AutoMovieEnginePrimitiveSphereRings";
import { AutoMovieEngineSolidMeshConstraints } from "./AutoMovieEngineSolidMeshConstraints";
import { AutoMovieEngineSweep } from "./AutoMovieEngineSweep";
import { clipPlanarPolygonEdge } from "./internal/clipPlanarPolygonEdge";
import { measureMeshGap } from "./internal/measureMeshGap";
import { placeModelPartMesh } from "./internal/placeModelPartMesh";
import { positive } from "./internal/positive";
import { representableVector } from "./internal/representableVector";
import { weldMeshCorners } from "./internal/weldMeshCorners";

/*
 * The three coordinate names in XYZ order.
 */
const AXES: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];

/*
 * The three unit coordinate directions box pruning projects along.
 */
const UNIT_AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/*
 * Feature edges bend the surface by more than this angle between face normals,
 * 30°.
 */
const FEATURE_COSINE: number = Math.cos(Math.PI / 6);

/*
 * Most feature edges one triangle keeps.
 */
const LIST_LIMIT: number = 16;

/*
 * The three coordinate names, read in a fixed order.
 */
const MEASURE_PROJECTION_INTERVALS_AXES: readonly ("x" | "y" | "z")[] = [
  "x",
  "y",
  "z",
];

/*
 * Shape state of a triangle with three distinct cells whose aspect is within
 * the limit, or was not asked about.
 */
const SOUND: number = 0;

/*
 * Shape state of a triangle whose corners weld onto fewer than three cells.
 */
const DEGENERATE: number = 1;

/*
 * Shape state of a triangle on three distinct cells whose aspect exceeds the
 * limit.
 */
const SLIVER: number = 2;

/* Within these edge magnitudes, squared lengths keep a finite working range. */
const MINIMUM_ASPECT_EDGE: number = 2 ** -500;

const MAXIMUM_ASPECT_EDGE: number = 2 ** 500;

/*
 * Most refinement steps one call admits. Each level multiplies the quad count
 * by four, so six levels already turn every cage corner into 1,024 quads, more
 * than a render or measurement cage needs, and a larger level only lets one
 * call exhaust memory.
 */
const MAX_LEVELS: number = 6;

/*
 * How aligned with world up a face normal may be before world up stops being a
 * usable in-plane reference: the cosine of about `0.081` degrees off level.
 */
const LEVEL_FACE_LIMIT: number = 1 - 1e-6;

/*
 * Largest edge cross product, out-of-plane distance, or backward turn one
 * authored face may carry and still count as zero.
 */
const FACE_EPSILON: number = 1e-9;

const PRODUCT_GRID: number = -3 * 1074;

const DETERMINANT_PRODUCTS: readonly (readonly [
  number,
  number,
  number,
  bigint,
])[] = [
  [0, 4, 8, 1n],
  [1, 5, 6, 1n],
  [2, 3, 7, 1n],
  [0, 5, 7, -1n],
  [1, 3, 8, -1n],
  [2, 4, 6, -1n],
];

/*
 * The four in-plane sides of a wall cell, each with the neighbour that hides
 * it. The two depth faces have no neighbour in a one-cell-deep wall and are
 * always emitted, so they are not listed.
 */
const WALL_CELL_SIDES: ReadonlyArray<
  readonly [axis: 0 | 1, outward: 1 | -1, alongX: number, alongY: number]
> = [
  [0, 1, 1, 0],
  [0, -1, -1, 0],
  [1, 1, 0, 1],
  [1, -1, 0, -1],
];

/*
 * The mutants every shape expectation runs on, in report order.
 */
const MUTANTS: readonly IAutoMovieFormExpectation.Mutant[] = ["box", "hull"];

/*
 * The fields that describe shape and so also run on the mutants.
 */
const SHAPE_FIELDS: readonly (keyof IAutoMovieFormExpectation)[] = [
  "size",
  "pieces",
  "genera",
  "solid",
  "empty",
];

/*
 * The three axes in order.
 */
const CHECK_FORM_EXPECTATION_AXES: readonly ("x" | "y" | "z")[] = [
  "x",
  "y",
  "z",
];

/*
 * A box's faces by corner, counter-clockwise from outside, in -X, +X, -Y, +Y,
 * -Z, +Z order.
 */
const BOX_FACES: readonly (readonly [number, number, number, number])[] = [
  [0, 4, 6, 2],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 2, 3, 1],
  [4, 5, 7, 6],
];

/*
 * Numbers stored per kept triangle: three corners, then the normal.
 */
const STRIDE: number = 13;

/*
 * A triangle whose doubled area, in square metres, is this small has no usable
 * plane.
 */
const PLANE_NORMAL_EPSILON: number = 1e-12;

/*
 * Slack, as a share of the triangle's doubled area, within which a point counts
 * as on it.
 */
const SURFACE_EPSILON: number = 1e-9;

/*
 * Iterations of both eigenvector searches.
 */
const EIGEN_STEPS: number = 512;

/*
 * Plan distance, in metres, within which a point counts as on a clip edge or a
 * lattice cut as on the footprint's edge.
 */
const CLIP_EPSILON: number = 1e-10;

/*
 * Largest admitted distance of a placement rotation's norm from one.
 */
const UNIT_QUATERNION_EPSILON: number = 1e-6;

const MINIMUM_NORMAL: number = 2 ** -1022;

/** Public operations for Auto Movie Engine Geometry. */
export namespace AutoMovieEngineGeometry {
  /**
   * Whether two closed subject boxes intersect.
   *
   * Both ends of each axis interval belong to the box, so boxes that only touch
   * on a face, edge or corner overlap. Collision broad phases rely on this to
   * keep touching candidates.
   */
  export function subjectBoxesOverlap(
    a: IAutoMovieSubjectBox,
    b: IAutoMovieSubjectBox,
  ): boolean {
    return (
      a.min.x <= b.max.x &&
      b.min.x <= a.max.x &&
      a.min.y <= b.max.y &&
      b.min.y <= a.max.y &&
      a.min.z <= b.max.z &&
      b.min.z <= a.max.z
    );
  }

  /**
   * Approximate an ellipse's perimeter from its two semi-axes with Ramanujan's
   * first formula, pi (3 (a + b) - sqrt((3a + b)(a + 3b))).
   *
   * The result is in the semi-axes' unit and scales with them. Equal semi-axes
   * give the circle's circumference, and two zero semi-axes give zero.
   *
   * @param a One nonnegative semi-axis.
   * @param b The other nonnegative semi-axis, in the same unit.
   * @returns The approximate perimeter.
   * @throws Error for a negative semi-axis or a perimeter beyond the binary64
   *   range.
   */
  export function ellipsePerimeterRamanujan1(a: number, b: number): number {
    if (a < 0 || b < 0) throw new Error("Ellipse semi-axes must be nonnegative.");
    const scale: number = Math.max(a, b);
    if (scale === 0) return 0;
    const product: number = (3 * a + b) * (a + 3 * b);
    // The upper bound detects overflow of this code's own product, not an
    // invalid input, and selects the scaled form.
    if (product !== Infinity && product >= 2 ** -1022)
      return Math.PI * (3 * (a + b) - Math.sqrt(product));

    // The direct product can leave the normal range before the perimeter does.
    const ratio: number = Math.min(a, b) / scale;
    const perimeter: number =
      scale *
      (Math.PI * (3 * (1 + ratio) - Math.sqrt((3 + ratio) * (1 + 3 * ratio))));
    // Detects overflow of this code's own rescaled result, not an invalid input.
    if (perimeter === Infinity)
      throw new Error("Ellipse perimeter is outside the binary64 range.");
    return perimeter;
  }

  /**
   * Select the usable patches of a model-space bicubic atlas.
   *
   * The model tolerance and retained XYZ coefficients must be representable in
   * millimetres. Global work policy requires a positive tolerance, at least one
   * cell and at least three vertices with safe integer limits. An invalid
   * coefficient, registry ordinal or canonical interval omits its incident
   * patches and preserves independent occurrences with their original IDs.
   * Source-fit diagnostics describe an independent qualification.
   */
  export function admitBicubicAtlas(
    input: IAutoMovieBicubicAtlasGeometry,
  ): IAutoMovieAdmitBicubicAtlas.IResult {
    if (
      !input.topologyDomain.trim() ||
      input.tolerance <= 0 ||
      // Detects overflow of this code's metre-to-millimetre conversion, not an
      // invalid input.
      overflowsMillimetres(input.tolerance) ||
      input.maxCells < 1 ||
      input.maxVertices < 3
    )
      throw new Error(
        "A named bicubic atlas needs a positive tolerance representable in millimetres and cell and vertex budgets",
      );
    const invalid: Set<number> = new Set(),
      diagnostics: string[] = [],
      patches: number[] = [],
      used: Set<number> = new Set();
    if (!input.patches.length)
      diagnostics.push(
        "No declared bicubic patches; empty generated geometry is incomplete and has no source fallback",
      );
    if (input.sourceFit !== undefined) {
      const fit: NonNullable<IAutoMovieBicubicAtlasGeometry["sourceFit"]> =
        input.sourceFit;
      if (fit.maximumResidual !== null && fit.maximumResidual < 0)
        diagnostics.push(
          "Malformed source-fit qualification metadata; structural geometry remains displayable",
        );
      else {
        for (const message of fit.diagnostics)
          diagnostics.push(`source-fit: ${message}`);
        if (!fit.qualified)
          diagnostics.push(
            `source-fit unqualified; ${fit.unqualifiedPatches.length} affected patches remain display candidates`,
          );
      }
    }
    for (let i: number = 0; i < input.controls.length; i++) {
      const point: IAutoMovieBicubicAtlasGeometry["controls"][number] =
        input.controls[i]!;
      // Detects overflow of this code's metre-to-millimetre conversion, not an
      // invalid input.
      if (
        overflowsMillimetres(point.x) ||
        overflowsMillimetres(point.y) ||
        overflowsMillimetres(point.z)
      ) {
        invalid.add(i);
        diagnostics.push(
          `Unrepresentable model-metre coefficient at controls[${i}]`,
        );
      }
    }
    const names: Set<string> = new Set();
    for (let i: number = 0; i < input.patches.length; i++) {
      const patch: IAutoMovieBicubicAtlasGeometry["patches"][number] =
        input.patches[i]!;
      if (
        !patch.id.trim() ||
        names.has(patch.id) ||
        patch.controlIds.length !== 16 ||
        Array.from(
          { length: 16 },
          (_: unknown, k: number): number => patch.controlIds[k]!,
        ).some(
          (id: number): boolean =>
            id < 0 || id >= input.controls.length || invalid.has(id),
        )
      ) {
        diagnostics.push(`Omitted structurally invalid patch at patches[${i}]`);
        continue;
      }
      names.add(patch.id);
      patches.push(i);
    }
    const authorities: Map<
        string,
        NonNullable<IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]>[number]
      > = new Map(),
      invalidAuthorities: Set<string> = new Set();
    for (const authority of input.boundaryAuthorities ?? []) {
      if (
        !authority.id.trim() ||
        authorities.has(authority.id) ||
        authority.controlIds.length !== 4 ||
        Array.from(
          { length: 4 },
          (_: unknown, k: number): number => authority.controlIds[k]!,
        ).some(
          (id: number): boolean =>
            id < 0 || id >= input.controls.length || invalid.has(id),
        )
      ) {
        diagnostics.push(
          "Omitted structurally invalid canonical boundary authority",
        );
        invalidAuthorities.add(authority.id);
        continue;
      }
      authorities.set(authority.id, authority);
    }
    for (const id of invalidAuthorities) authorities.delete(id);
    const bindings: Set<string> = new Set(),
      omitted: Set<string> = new Set();
    const admittedBindings: NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
    > = [];
    for (const binding of input.boundaryBindings ?? []) {
      const key: string = `${binding.patch}:${binding.side}`;
      if (
        !names.has(binding.patch) ||
        !authorities.has(binding.authority) ||
        !binding.normalFan.trim() ||
        bindings.has(key) ||
        binding.start < 0 ||
        binding.start > 1 ||
        binding.end < 0 ||
        binding.end > 1 ||
        binding.start === binding.end
      ) {
        diagnostics.push(
          `Omitted incident patch for invalid canonical boundary binding ${key}`,
        );
        if (names.has(binding.patch)) omitted.add(binding.patch);
        continue;
      }
      bindings.add(key);
      admittedBindings.push(binding);
    }
    const retained: number[] = patches.filter(
      (id: number): boolean => !omitted.has(input.patches[id]!.id),
    );
    const retainedNames: Set<string> = new Set(
      retained.map((id: number): string => input.patches[id]!.id),
    );
    const boundaryBindings: NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
    > = admittedBindings.filter(
      (
        binding: NonNullable<
          IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
        >[number],
      ): boolean => retainedNames.has(binding.patch),
    );
    const usedAuthorities: Set<string> = new Set(
      boundaryBindings.map(
        (
          binding: NonNullable<
            IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
          >[number],
        ): string => binding.authority,
      ),
    );
    const boundaryAuthorities: NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
    > = [...authorities.values()].filter(
      (
        authority: NonNullable<
          IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
        >[number],
      ): boolean => usedAuthorities.has(authority.id),
    );
    for (const id of retained)
      for (const control of input.patches[id]!.controlIds) used.add(control);
    for (const authority of boundaryAuthorities)
      for (const id of authority.controlIds) used.add(id);
    return {
      patches: retained,
      controls: [...used].sort((a: number, b: number): number => a - b),
      diagnostics,
      boundaryAuthorities,
      boundaryBindings,
    };
  }

  /**
   * Admit every emitted triangle of a deformed mesh by area and orientation.
   *
   * For each triangle of `indices`, the source and deformed area vectors over
   * the same three vertices must be finite and nonzero. The source unit normal
   * is transported through each corner's cofactor matrix (row-major, nine
   * entries per vertex) and must stay finite and nonzero there, its direction
   * kept by rescaling when only its norm overflows; the deformed normal must
   * agree positively with the sum of the three unit transported normals.
   * Positions are flat XYZ in one frame. A failure throws and names the
   * triangle ordinal, and for a transport failure the vertex; inputs are read
   * only. Every index must address a vertex of all four arrays, which
   * `createMeshDeformer` checks before calling.
   *
   * Compare a straight output face with the differential orientation of its
   * source face. Cofactors are det(J) * inverse(J)-transpose, so their positive
   * scalar does not alter orientation. Normalizing each transported face normal
   * before summation gives every corner equal weight, independent of local area
   * stretch. Comparing old and new area vectors directly would incorrectly
   * refuse an orientation-preserving bend that turns the face through 90
   * degrees.
   *
   * Cross products have square-metre units; normalized orientation is unitless.
   * No absolute area epsilon excludes a small but representable triangle. A
   * collapsed or opposing sampled face needs finer tessellation or a different
   * field, even when all of its endpoint Jacobians remain positive.
   */
  export function assertDeformedTriangles(
    source: readonly number[],
    target: readonly number[],
    indices: readonly number[],
    cofactors: readonly (readonly number[])[],
  ): void {
    const before: Float64Array = new Float64Array(3);
    const after: Float64Array = new Float64Array(3);
    for (let corner: number = 0; corner < indices.length; corner += 3) {
      const triangle: number = corner / 3;
      const a: number = indices[corner]!;
      const b: number = indices[corner + 1]!;
      const c: number = indices[corner + 2]!;
      const represented: boolean =
        writeAreaVector(source, a, b, c, before) &&
        writeAreaVector(target, a, b, c, after);
      const beforeLength: number = Math.hypot(
        before[0]!,
        before[1]!,
        before[2]!,
      );
      const afterLength: number = Math.hypot(after[0]!, after[1]!, after[2]!);
      if (
        !represented ||
        beforeLength === 0 ||
        afterLength === 0 ||
        AutoMovieEngineMath.overflowsBinary64(beforeLength) ||
        AutoMovieEngineMath.overflowsBinary64(afterLength)
      )
        throw new Error(
          `Mesh deformation triangle ${triangle} needs nonzero source and output area without overflow.`,
        );
      const nx: number = before[0]! / beforeLength;
      const ny: number = before[1]! / beforeLength;
      const nz: number = before[2]! / beforeLength;
      let ex: number = 0;
      let ey: number = 0;
      let ez: number = 0;
      for (let offset: number = 0; offset < 3; ++offset) {
        const vertex: number = indices[corner + offset]!;
        const matrix: readonly number[] = cofactors[vertex]!;
        let tx: number = matrix[0]! * nx + matrix[1]! * ny + matrix[2]! * nz;
        let ty: number = matrix[3]! * nx + matrix[4]! * ny + matrix[5]! * nz;
        let tz: number = matrix[6]! * nx + matrix[7]! * ny + matrix[8]! * nz;
        let length: number = Math.hypot(tx, ty, tz);
        // Detects overflow of this code's own transported norm, not an invalid
        // input, and selects the rescaled direction.
        if (length === Infinity) {
          // Finite components whose norm overflows still carry a direction;
          // dividing by the largest one keeps that corner's equal weight.
          const scale: number = Math.max(
            Math.abs(tx),
            Math.abs(ty),
            Math.abs(tz),
          );
          // Detects an overflowed component, which carries no direction.
          if (scale === Infinity)
            throw new Error(
              `Mesh deformation triangle ${triangle} cannot transport its source orientation through vertex ${vertex}.`,
            );
          tx /= scale;
          ty /= scale;
          tz /= scale;
          length = Math.hypot(tx, ty, tz);
        }
        if (length <= 0)
          throw new Error(
            `Mesh deformation triangle ${triangle} cannot transport its source orientation through vertex ${vertex}.`,
          );
        ex += tx / length;
        ey += ty / length;
        ez += tz / length;
      }
      const agreement: number =
        (after[0]! / afterLength) * ex +
        (after[1]! / afterLength) * ey +
        (after[2]! / afterLength) * ez;
      if (agreement <= 0)
        throw new Error(
          `Mesh deformation triangle ${triangle} opposes its transported surface orientation.`,
        );
    }
  }

  /**
   * Read the convex and concave feature distances at a triangle point.
   *
   * Supply the bind-pose point and original triangle ordinal from a measured
   * feature table. Each sign returns its nearest listed segment distance,
   * capped at the table's reach. Missing signs return reach. A full
   * sixteen-edge row may exclude other nearby edges. An unknown triangle
   * ordinal raises an error.
   */
  export function featureEdgeDistance(
    props: IAutoMovieFeatureEdgeDistance.IProps,
  ): IAutoMovieFeatureEdgeDistance.IResult {
    return readFeatureEdgeDistance(
      props.edges.triangles[props.triangle],
      props.edges.reach,
      props.triangle,
      props.point,
      (index: number): IFeatureEdgeReader =>
        prepareFeatureEdge(props.edges.edges[index]!),
    );
  }

  /** Prepare the shared segment readers of a measured feature-edge table. */
  export function prepareFeatureEdgeDistance(
    measured: IAutoMovieMeasureFeatureEdges.IResult,
  ): (
    triangle: number,
    point: IAutoMovieVector3,
  ) => IAutoMovieFeatureEdgeDistance.IResult {
    const edges: IFeatureEdgeReader[] = measured.edges.map(prepareFeatureEdge);
    const triangles: number[][] = measured.triangles.map(
      (list: number[]): number[] => list.slice(),
    );
    const { reach }: IAutoMovieMeasureFeatureEdges.IResult = measured;
    const edgeAt = (index: number): IFeatureEdgeReader => edges[index]!;
    return (
      triangle: number,
      point: IAutoMovieVector3,
    ): IAutoMovieFeatureEdgeDistance.IResult =>
      readFeatureEdgeDistance(
        triangles[triangle],
        reach,
        triangle,
        point,
        edgeAt,
      );
  }

  /**
   * Prove a lower bound on the separation of two represented convex hulls in
   * metres.
   *
   * Supply nonempty finite XYZ vertex runs in one frame. Degenerate hulls may
   * be points or segments. Candidate axes come from face normals, the first
   * vertex displacement and closest segment witnesses. A zero bound leaves
   * separation unresolved. A nonnegative sufficient bound allows an early
   * return, while its default of infinity examines every candidate. The
   * optional spend callback accounts for attempted triples, projections and
   * pair calculations.
   */
  export function boundConvexSeparation(
    a: readonly IAutoMovieVector3[],
    b: readonly IAutoMovieVector3[],
    sufficient: number = Infinity,
    spend?: () => void,
  ): number {
    if (a.length < 1 || b.length < 1 || sufficient < 0)
      throw new Error(
        "Convex separation requires nonempty vertex runs and a nonnegative target.",
      );
    let best: number = 0;
    function offer(raw: IAutoMovieVector3): boolean {
      spend?.();
      best = Math.max(best, boundProjectionSeparation(a, b, raw));
      return best >= sufficient;
    }
    // Cross products only propose stored directions; their rounding is never a
    // bound on geometry. Scaling their operands prevents gratuitous overflow.
    // Resident queries pass their triangle as b; its one face normal is the
    // inexpensive direction most likely to prove a nearby exterior patch.
    for (const vertices of [b, a])
      for (let i: number = 0; i < vertices.length - 2; i++)
        for (let j: number = i + 1; j < vertices.length - 1; j++)
          for (let k: number = j + 1; k < vertices.length; k++) {
            spend?.();
            const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              vertices[j]!,
              vertices[i]!,
            );
            const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              vertices[k]!,
              vertices[i]!,
            );
            const scale: number = Math.max(
              Math.abs(u.x),
              Math.abs(u.y),
              Math.abs(u.z),
              Math.abs(v.x),
              Math.abs(v.y),
              Math.abs(v.z),
            );
            // Face differences of finite vertices can overflow binary64.
            if (AutoMovieEngineMath.overflowsBinary64(scale))
              throw new Error("Convex separation face differences overflow.");
            if (
              scale > 0 &&
              offer(
                AutoMovieEngineVector3.cross(
                  divideVector(u, scale),
                  divideVector(v, scale),
                ),
              )
            )
              return best;
          }
    if (offer(AutoMovieEngineVector3.subtract(a[0]!, b[0]!))) return best;
    const aPairs: [number, number][] = vertexPairs(a.length);
    const bPairs: [number, number][] = vertexPairs(b.length);
    // A supplied spend callback may change what is read next. In that case
    // read both spans after charging each pair, as the unprepared query did.
    const resident: solveClosestSegmentParameters.IPreparedClosestSegment[] | undefined =
      spend === undefined && sufficient === Infinity && aPairs.length > 1
        ? bPairs.map(([r, s]) =>
            solveClosestSegmentParameters.prepareClosestSegment(b[r]!, b[s]!),
          )
        : undefined;
    for (const [p, q] of aPairs) {
      const first: solveClosestSegmentParameters.IPreparedClosestSegment | undefined =
        spend === undefined && bPairs.length > 1
          ? solveClosestSegmentParameters.prepareClosestSegment(a[p]!, a[q]!)
          : undefined;
      for (let j: number = 0; j < bPairs.length; ++j) {
        const [r, s] = bPairs[j]!;
        spend?.();
        const hit: IAutoMovieClosestSegmentPoints = solveClosestSegmentParameters.closestPreparedSegmentPoints(
          first ?? solveClosestSegmentParameters.prepareClosestSegment(a[p]!, a[q]!),
          resident?.[j] ?? solveClosestSegmentParameters.prepareClosestSegment(b[r]!, b[s]!),
        );
        if (offer(AutoMovieEngineVector3.subtract(hit.pointA, hit.pointB)))
          return best;
      }
    }
    return best;
  }

  /**
   * Bound squared XYZ distance from a point to a query box.
   *
   * Supply an admitted point and bounds in metres. With an omitted cutoff,
   * return the entire squared distance. A nonnegative squared cutoff permits
   * returning an X or XY partial sum as soon as it exceeds the cutoff. Equality
   * continues so equally near features remain eligible.
   */
  export function boundMeshQueryPoint(
    node: Readonly<Pick<IAutoMovieSpatialQueryEntry, "low" | "high">>,
    point: readonly number[],
    cutoff: number = Infinity,
  ): number {
    const low: number[] = node.low;
    const high: number[] = node.high;
    const x: number = Math.max(0, low[0]! - point[0]!, point[0]! - high[0]!);
    const xx: number = x * x;
    if (xx > cutoff) return xx;

    const y: number = Math.max(0, low[1]! - point[1]!, point[1]! - high[1]!);
    const xy: number = xx + y * y;
    if (xy > cutoff) return xy;

    const z: number = Math.max(0, low[2]! - point[2]!, point[2]! - high[2]!);
    return xy + z * z;
  }

  /**
   * Prove a convex-hull separation lower bound along one supplied direction.
   *
   * Both nonempty vertex runs and the direction use one finite XYZ frame.
   * Return a nonnegative bound in metres. A zero direction or overlapping
   * projection intervals returns zero, which leaves separation unresolved. An
   * empty run or unrepresentable projection enclosure raises an error. A
   * coordinate-axis proof can use two opposite box corners.
   */
  export function boundProjectionSeparation(
    a: readonly IAutoMovieVector3[],
    b: readonly IAutoMovieVector3[],
    raw: IAutoMovieVector3,
  ): number {
    if (a.length === 0 || b.length === 0)
      throw new Error(
        "Projection separation requires nonempty vertices and direction.",
      );
    const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(
      a.concat(b),
      raw,
      a[0],
    );
    if (measured.normUpper === 0) return 0;
    let leftLow: number = Infinity;
    let leftHigh: number = -Infinity;
    let rightLow: number = Infinity;
    let rightHigh: number = -Infinity;
    measured.intervals.forEach(
      ([low, high]: [number, number], index: number): void => {
        if (index < a.length) {
          leftLow = Math.min(leftLow, low);
          leftHigh = Math.max(leftHigh, high);
        } else {
          rightLow = Math.min(rightLow, low);
          rightHigh = Math.max(rightHigh, high);
        }
      },
    );
    const gap: number = Math.max(
      AutoMovieEngineMath.adjacentFloat64(leftLow - rightHigh, false),
      AutoMovieEngineMath.adjacentFloat64(rightLow - leftHigh, false),
    );
    return gap > 0
      ? Math.max(
          0,
          AutoMovieEngineMath.adjacentFloat64(gap / measured.normUpper, false),
        )
      : 0;
  }

  /**
   * Bound how far one support triangle can contact an anchored fan.
   *
   * The fan lists its registered root first, then the two row corners. Supply
   * both triangles in the same finite metre frame. A positive outward slab gap
   * for both corners permits a conservative metre cap around the root.
   * Collapsed support or a nonpositive corner gap leaves the proof false. The
   * returned slab quantities apply to that support triangle. Malformed triangle
   * records or unrepresentable slab arithmetic raise errors.
   */
  export function boundTriangleAttachmentContact(
    fan: readonly IAutoMovieVector3[],
    support: readonly IAutoMovieVector3[],
  ): IAutoMovieTriangleAttachmentContactBound {
    const vertices: IAutoMovieVector3[] = [...support, ...fan];
    if (
      fan.length !== 3 ||
      support.length !== 3 ||
      !vertices.every(
        (p: IAutoMovieVector3 | undefined | null): boolean =>
          p !== undefined && p !== null,
      )
    )
      throw new Error(
        "Attachment contact needs complete fan and support triangles.",
      );
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      support[1]!,
      support[0]!,
    );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      support[2]!,
      support[0]!,
    );
    const scale: number = Math.max(
      Math.abs(u.x),
      Math.abs(u.y),
      Math.abs(u.z),
      Math.abs(v.x),
      Math.abs(v.y),
      Math.abs(v.z),
    );
    // A support difference of finite corners can overflow binary64.
    if (AutoMovieEngineMath.overflowsBinary64(scale))
      throw new Error("Attachment support differences must remain finite.");
    if (scale === 0)
      return { proved: false, cap: 0, cornerGap: 0, rootDeficit: 0 };
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      { x: u.x / scale, y: u.y / scale, z: u.z / scale },
      { x: v.x / scale, y: v.y / scale, z: v.z / scale },
    );
    const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(
      vertices,
      direction,
      support[0],
    );
    if (measured.normUpper === 0)
      return { proved: false, cap: 0, cornerGap: 0, rootDeficit: 0 };
    // Intervals follow `vertices`: three support corners, the root, two corners.
    const slab: [number, number][] = measured.intervals;
    const top: number = Math.max(slab[0]![1], slab[1]![1], slab[2]![1]);
    const deficit: number = Math.max(
      0,
      AutoMovieEngineMath.adjacentFloat64(top - slab[3]![0], true),
    );
    const gap: number = AutoMovieEngineMath.adjacentFloat64(
      Math.min(slab[4]![0], slab[5]![0]) - top,
      false,
    );
    if (gap <= 0)
      return { proved: false, cap: 0, cornerGap: gap, rootDeficit: deficit };
    const fraction: number = Math.min(
      1,
      AutoMovieEngineMath.adjacentFloat64(
        deficit / AutoMovieEngineMath.adjacentFloat64(deficit + gap, false),
        true,
      ),
    );
    let length: number = 0;
    for (const corner of [fan[1]!, fan[2]!]) {
      let l1: number = 0;
      for (const axis of ["x", "y", "z"] as const) {
        const difference: number = corner[axis] - fan[0]![axis];
        l1 = AutoMovieEngineMath.adjacentFloat64(
          l1 +
            Math.max(
              Math.abs(AutoMovieEngineMath.adjacentFloat64(difference, false)),
              Math.abs(AutoMovieEngineMath.adjacentFloat64(difference, true)),
            ),
          true,
        );
      }
      length = Math.max(length, l1);
    }
    return {
      proved: true,
      cap: AutoMovieEngineMath.adjacentFloat64(length * fraction, true),
      cornerGap: gap,
      rootDeficit: deficit,
    };
  }

  /**
   * Build a median box hierarchy over admitted entries in one metre frame.
   *
   * Unions bound every descendant. For more than twelve entries, sort the
   * caller's array by centre on the widest axis and split it at the median.
   * Axis ties prefer X, then Y, then Z, and centre ties retain input order.
   * Smaller populations keep the original array as one leaf. An empty leaf has
   * infinity union sentinels. Rebuild or refit after its entry geometry
   * changes.
   */
  export function buildMeshQueryHierarchy<
    T extends IAutoMovieMeshQueryHierarchy.IEntry,
  >(entries: T[]): IAutoMovieMeshQueryHierarchy<T> {
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    for (const entry of entries)
      for (let axis: number = 0; axis < 3; axis++) {
        low[axis] = Math.min(low[axis]!, entry.low[axis]!);
        high[axis] = Math.max(high[axis]!, entry.high[axis]!);
      }
    if (entries.length <= 12)
      return { type: "leaf", low, high, triangles: entries };
    let axis: number = 0;
    for (let candidate: number = 1; candidate < 3; candidate++)
      if (high[candidate]! - low[candidate]! > high[axis]! - low[axis]!)
        axis = candidate;
    entries.sort((a: T, b: T): number => a.centre[axis]! - b.centre[axis]!);
    const middle: number = Math.floor(entries.length / 2);
    return {
      type: "branch",
      low,
      high,
      left: buildMeshQueryHierarchy(entries.slice(0, middle)),
      right: buildMeshQueryHierarchy(entries.slice(middle)),
    };
  }

  /**
   * Return resident entries ordered by their first grid cell shared with a
   * subject box.
   *
   * The overlap population includes contact on actual box boundaries. The
   * shared-cell population tests intersections of integer cell ranges. Use a
   * positive cell width in metres. Infinity places all finite coordinates in
   * one cell. The result borrows entries and orders them by first cell in XYZ
   * order, then original ordinal.
   */
  export function collectSpatialQueryCandidates<
    T extends IAutoMovieSpatialQueryEntry,
  >(
    hierarchy: IAutoMovieMeshQueryHierarchy<T>,
    subject: IAutoMovieSpatialQueryEntry,
    cell: number,
    population: "overlap" | "shared-cell",
  ): T[] {
    if (cell <= 0)
      throw new Error("Spatial candidate ordering needs a positive cell width.");
    function cellOf(value: number): number {
      return Math.floor(value / cell);
    }
    const coordinate: (value: number) => number =
      population === "shared-cell" ? cellOf : (value: number): number => value;
    const subjectLow: number[] = subject.low.map(coordinate);
    const subjectHigh: number[] = subject.high.map(coordinate);
    function overlaps(low: number[], high: number[]): boolean {
      for (let axis: number = 0; axis < 3; axis++)
        if (
          coordinate(high[axis]!) < subjectLow[axis]! ||
          coordinate(low[axis]!) > subjectHigh[axis]!
        )
          return false;
      return true;
    }
    const candidates: T[] = [];
    const pending: IAutoMovieMeshQueryHierarchy<T>[] = [hierarchy];
    while (pending.length > 0) {
      const node: IAutoMovieMeshQueryHierarchy<T> = pending.pop()!;
      if (node.type !== "leaf" && node.type !== "branch")
        throw new Error("Mesh query hierarchy needs a leaf or branch node.");
      if (!overlaps(node.low, node.high)) continue;
      if (node.type === "leaf") {
        for (const entry of node.triangles)
          if (overlaps(entry.low, entry.high)) candidates.push(entry);
      } else pending.push(node.left, node.right);
    }
    if (candidates.length < 2) return candidates;
    const floor: number[] =
      population === "shared-cell" ? subjectLow : subjectLow.map(cellOf);
    return candidates
      .map((entry) => ({
        entry,
        cell: [0, 1, 2].map((axis) =>
          Math.max(floor[axis]!, cellOf(entry.low[axis]!)),
        ),
      }))
      .sort((a, b): number => {
        for (let axis: number = 0; axis < 3; axis++) {
          if (a.cell[axis]! < b.cell[axis]!) return -1;
          if (a.cell[axis]! > b.cell[axis]!) return 1;
        }
        return a.entry.ordinal - b.entry.ordinal;
      })
      .map(({ entry }): T => entry);
  }

  /**
   * ## Form a shared bicubic atlas from cubic centre and ellipse-radius profiles.
   *
   * Each quarter uses the tangent-matching circular cubic with k = 4 (sqrt(2)
   *
   * 1. / 3. Its radial deviation from the unit circle is below 0.000273:
   *    differentiating x(t)^2 + z(t)^2 locates the interior extrema. Applying
   *    the diagonal ellipse scale bounds the section's Hausdorff deviation by
   *    that constant times its largest half-axis. This is a separate geometric
   *    approximation from the atlas-to-triangle tolerance and any observation
   *    error. Clockwise angular U and increasing physical Y make U cross V
   *    outward. Adjacent spans share coefficient identity at equal endpoints;
   *    each patch keeps its own analytic normal fan so a C0-only axial join
   *    retains both limits. C1 remains the caller's constraint rather than an
   *    inferred property.
   *
   * Supply finite adjacent Y intervals, finite centre controls, positive finite
   * radii and exactly shared endpoints. The returned coefficients are finite
   * model metres, with exact authored Y at each endpoint. This producer
   * forwards a positive finite tolerance and positive safe integer budgets.
   * Realizing the result requires a vertex budget of at least three.
   */
  export function createEllipticLoftAtlas(
    input: IAutoMovieCreateEllipticLoftAtlas.IInput,
  ): IAutoMovieCreateEllipticLoftAtlas.IResult {
    if (
      !input.loft.spans.length ||
      !input.topologyDomain.trim() ||
      input.tolerance <= 0 ||
      input.maxCells <= 0 ||
      input.maxVertices <= 0
    )
      throw new Error(
        "An ordered elliptic loft, identity and positive atlas budgets are required",
      );
    const fields: readonly ("radiusX" | "radiusZ" | "centreX" | "centreZ")[] = [
      "radiusX",
      "radiusZ",
      "centreX",
      "centreZ",
    ];
    let maximumRadius: number = 0;
    for (let index: number = 0; index < input.loft.spans.length; index++) {
      const span: IAutoMovieEllipticLoft["spans"][number] =
        input.loft.spans[index];
      const previous: IAutoMovieEllipticLoft["spans"][number] | undefined =
        input.loft.spans[index - 1];
      if (
        span.interval.lowerY >= span.interval.upperY ||
        (previous !== undefined &&
          previous.interval.upperY !== span.interval.lowerY)
      )
        throw new Error(
          "Elliptic loft intervals must be increasing and exactly adjacent",
        );
      for (const field of fields) {
        const radius: boolean = field === "radiusX" || field === "radiusZ";
        for (let control: number = 0; control < 4; control++) {
          const value: number = span[field][control];
          if (radius && value <= 0)
            throw new Error("Elliptic radii need positive controls");
          if (radius) maximumRadius = Math.max(maximumRadius, value);
        }
        if (previous !== undefined && previous[field][3] !== span[field][0])
          throw new Error(
            "Adjacent elliptic profiles must share their endpoint coefficients exactly",
          );
      }
    }
    const k: number = (4 * (Math.SQRT2 - 1)) / 3;
    const circle: readonly [number, number][] = [
      [1, 0],
      [1, -k],
      [k, -1],
      [0, -1],
      [-k, -1],
      [-1, -k],
      [-1, 0],
      [-1, k],
      [-k, 1],
      [0, 1],
      [k, 1],
      [1, k],
    ];
    const controls: IAutoMovieVector3[] = [];
    const patches: IAutoMovieBicubicAtlasGeometry["patches"] = [];
    for (let index: number = 0; index < input.loft.spans.length; index++) {
      const span: IAutoMovieEllipticLoft["spans"][number] =
        input.loft.spans[index];
      const { lowerY, upperY }: typeof span.interval = span.interval;
      for (let row: number = index === 0 ? 0 : 1; row < 4; row++) {
        const t: number = row / 3;
        const x0: number = span.centreX[row];
        const z0: number = span.centreZ[row];
        const rx: number = span.radiusX[row];
        const rz: number = span.radiusZ[row];
        let y: number =
          row === 0
            ? lowerY
            : row === 3
              ? upperY
              : lowerY + (upperY - lowerY) * t;
        // Overflow of this code's own span difference selects the convex form;
        // this never judges an input.
        if (y === Infinity) y = lowerY * (1 - t) + upperY * t;
        for (const angular of circle) {
          const x: number = x0 + rx * angular[0];
          const z: number = z0 + rz * angular[1];
          // Detects overflow of this code's own control placement, not an
          // invalid input.
          if (
            AutoMovieEngineMath.overflowsBinary64(x) ||
            AutoMovieEngineMath.overflowsBinary64(y) ||
            AutoMovieEngineMath.overflowsBinary64(z)
          )
            throw new Error(
              "Elliptic loft coefficient is not representable in model metres",
            );
          controls.push({ x, y, z });
        }
      }
      for (let quarter: number = 0; quarter < 4; quarter++) {
        const controlIds: number[] = [];
        const quarterStart: number = 3 * quarter;
        for (let row: number = 0; row < 4; row++) {
          const first: number = 12 * (3 * index + row);
          for (let angular: number = 0; angular < 4; angular++)
            controlIds.push(first + ((quarterStart + angular) % 12));
        }
        patches.push({ id: `span.${index}.quarter.${quarter}`, controlIds });
      }
    }
    const boundaryAuthorities: NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
    > = [];
    const boundaryBindings: NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
    > = [];
    const authorities: Map<string, string> = new Map();
    const sides: readonly (readonly number[])[] = [
      [0, 1, 2, 3],
      [3, 7, 11, 15],
      [12, 13, 14, 15],
      [0, 4, 8, 12],
    ];
    for (const patch of patches)
      for (let side: number = 0; side < 4; side++) {
        const ids: number[] = sides[side].map(
          (slot: number): number => patch.controlIds[slot],
        );
        const reversed: boolean = ids[0] > ids[3];
        const canonical: [number, number, number, number] = (
          reversed ? [...ids].reverse() : ids
        ) as [number, number, number, number];
        const key: string = canonical.join(":");
        let authority: string | undefined = authorities.get(key);
        if (authority === undefined) {
          authority = `edge.${authorities.size}`;
          authorities.set(key, authority);
          boundaryAuthorities.push({ id: authority, controlIds: canonical });
        }
        boundaryBindings.push({
          patch: patch.id,
          side: side as 0 | 1 | 2 | 3,
          authority,
          start: reversed ? 1 : 0,
          end: reversed ? 0 : 1,
          normalFan: patch.id,
        });
      }
    return {
      geometry: {
        type: "bicubic-atlas",
        topologyDomain: input.topologyDomain,
        controls,
        patches,
        boundaryAuthorities,
        boundaryBindings,
        tolerance: input.tolerance,
        maxCells: input.maxCells,
        maxVertices: input.maxVertices,
      },
      arcDeviationBound: Math.max(Number.MIN_VALUE, 0.000273 * maximumRadius),
    };
  }

  /**
   * Compile compact deformation fields into an operation that deforms a mesh.
   *
   * Each field moves points inside its axis-aligned ellipsoid by its
   * displacement plus its stretch times the offset from its centre, weighted by
   * `(1 - r^2)^3` of the normalized radius `r` and zero outside. Every vertex
   * uses the same summed map, and normals are transported by its analytic
   * cofactor (inverse-transpose) matrix, so splitting one skin into material
   * regions cannot open a lighting seam. UVs, triangle identities and skin
   * bindings are kept; physical source correspondence is copied and checked
   * before and after, so a vertex-specific influence cannot separate declared
   * aliases, while a mesh without it keeps welding by current position. Fields
   * are copied at compile time; meshes and influences are only read, and each
   * call returns a new mesh.
   *
   * An optional influence supplies, per vertex, a mask weight `f` in [0, 1] and
   * its gradient in inverse metres. For displacement `d` the composed map is
   * `p
   *
   * - F d`with Jacobian`I + f (J - I) + outer(d, grad f)`. Apply an attachment
   *   mask here, before the orientation checks, rather than scaling the
   *   returned displacement afterwards and invalidating the checked geometry.
   *   The caller owns the samples' provenance and their behaviour between
   *   vertices.
   *
   * Compilation throws on a nonpositive radius. A call throws on a malformed
   * index buffer, a normal buffer not aligned to the positions, a wrong
   * influence count or an influence outside its domain, a Jacobian that
   * reverses orientation at a vertex, a result that overflows, and, through
   * `assertDeformedTriangles`, an emitted triangle that collapses or disagrees
   * with its source orientation transported by its three vertex Jacobians. That
   * is a tessellation check, not a global self-intersection test or a proof of
   * the field between vertices.
   *
   * @param fields Deformation fields in the mesh's local metre frame.
   * @returns The deformation operation.
   */
  export function createMeshDeformer(
    fields: readonly IAutoMovieMeshDeformationField[],
  ): (
    mesh: IAutoMovieMesh,
    influence?: readonly IAutoMovieMeshDeformationInfluence[],
  ) => IAutoMovieMesh {
    const packed: IPackedField[] = fields.map(
      (field: IAutoMovieMeshDeformationField): IPackedField => {
        const center: number[] = AutoMovieEngineVector3.toTuple(field.center);
        const radius: number[] = AutoMovieEngineVector3.toTuple(field.radius);
        const displacement: number[] = AutoMovieEngineVector3.toTuple(
          field.displacement,
        );
        const stretch: number[] = AutoMovieEngineVector3.toTuple(field.stretch);
        if (radius.some((value: number): boolean => value <= 0))
          throw new Error(
            "Mesh deformation fields need vectors and strictly positive radii.",
          );
        return { center, radius, displacement, stretch };
      },
    );
    return (
      mesh: IAutoMovieMesh,
      influence?: readonly IAutoMovieMeshDeformationInfluence[],
    ): IAutoMovieMesh => {
      if (mesh.physicalVertices !== undefined)
        AutoMovieEngineMath.resolveMeshPhysicalVertices(mesh);
      const indices: number[] = triangleIndicesOf(mesh, "Mesh deformation");
      if (
        mesh.normals !== null &&
        mesh.normals.length !== mesh.positions.length
      )
        throw new Error(
          "Mesh deformation needs complete positions, aligned normals and resident triangle indices.",
        );
      if (
        influence !== undefined &&
        (influence.length !== mesh.positions.length / 3 ||
          influence.some(
            ({ weight }: IAutoMovieMeshDeformationInfluence): boolean =>
              weight < 0 || weight > 1,
          ))
      )
        throw new Error("Mesh influence needs one bounded weight per vertex.");
      const positions: number[] = [];
      const normals: number[] | null = mesh.normals === null ? null : [];
      // Store the analytic cofactor matrix even when shading normals are absent.
      // Topological orientation belongs to each source face's winding, not to
      // smooth normals supplied by a caller or reconstructed from the result.
      const cofactors: number[][] = [];
      for (
        let vertex: number = 0;
        vertex < mesh.positions.length;
        vertex += 3
      ) {
        const point: number[] = mesh.positions.slice(vertex, vertex + 3);
        const target: number[] = [...point];
        const jacobian: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
        for (const field of packed) {
          const dx: number = point[0]! - field.center[0]!;
          const dy: number = point[1]! - field.center[1]!;
          const dz: number = point[2]! - field.center[2]!;
          // A compact field and its derivative are zero outside its support.
          // Reject the bounding box before allocating vectors or evaluating the
          // ellipsoid, since local anatomy affects only a small part of a mesh.
          if (
            Math.abs(dx) >= field.radius[0]! ||
            Math.abs(dy) >= field.radius[1]! ||
            Math.abs(dz) >= field.radius[2]!
          )
            continue;
          const delta: number[] = [dx, dy, dz];
          const coordinates: number[] = delta.map(
            (value: number, axis: number): number =>
              value / field.radius[axis]!,
          );
          const squared: number = coordinates.reduce(
            (sum: number, value: number): number => sum + value ** 2,
            0,
          );
          if (squared >= 1) continue;
          const remaining: number = 1 - squared;
          const weight: number = remaining ** 3;
          const derivative: number = -6 * remaining ** 2;
          for (let row: number = 0; row < 3; row++) {
            const movement: number =
              field.displacement[row]! + field.stretch[row]! * delta[row]!;
            target[row] += weight * movement;
            // Finite displacements and stretches can overflow their sum.
            if (
              AutoMovieEngineMath.overflowsBinary64(movement) ||
              AutoMovieEngineMath.overflowsBinary64(target[row]!)
            )
              throw new Error(
                "Mesh deformation must not overflow and must preserve local surface orientation.",
              );
            for (let column: number = 0; column < 3; column++)
              // Form movement*gradient(weight) as a dimensionless ratio. A
              // physical radius squared can underflow/overflow even when this
              // product is finite, including a neutral field's exact zero term.
              jacobian[row * 3 + column] +=
                derivative *
                ((movement * coordinates[column]!) / field.radius[column]!);
            jacobian[row * 3 + row] += weight * field.stretch[row]!;
          }
        }
        if (influence !== undefined) {
          const sample: IAutoMovieMeshDeformationInfluence =
            influence[vertex / 3]!;
          const gradient: number[] = AutoMovieEngineVector3.toTuple(
            sample.gradient,
          );
          for (let row: number = 0; row < 3; row++) {
            const displacement: number = target[row]! - point[row]!;
            target[row] = point[row]! + sample.weight * displacement;
            for (let column: number = 0; column < 3; column++) {
              const identity: number = row === column ? 1 : 0;
              jacobian[3 * row + column] =
                identity +
                sample.weight * (jacobian[3 * row + column]! - identity) +
                displacement * gradient[column]!;
            }
          }
        }
        const { matrix }: IAutoMovieJacobianCofactor =
          AutoMovieEngineMath.cofactorJacobian(jacobian);
        if (target.some(AutoMovieEngineMath.overflowsBinary64))
          throw new Error(
            "Mesh deformation must not overflow and must preserve local surface orientation.",
          );
        positions.push(target[0]!, target[1]!, target[2]!);
        cofactors.push(matrix);
        if (normals !== null) {
          const bc: IAutoMovieVector3 = AutoMovieEngineVector3.create(
            matrix[0]!,
            matrix[3]!,
            matrix[6]!,
          );
          const ca: IAutoMovieVector3 = AutoMovieEngineVector3.create(
            matrix[1]!,
            matrix[4]!,
            matrix[7]!,
          );
          const ab: IAutoMovieVector3 = AutoMovieEngineVector3.create(
            matrix[2]!,
            matrix[5]!,
            matrix[8]!,
          );
          const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.scale(bc, mesh.normals![vertex]!),
                AutoMovieEngineVector3.scale(ca, mesh.normals![vertex + 1]!),
              ),
              AutoMovieEngineVector3.scale(ab, mesh.normals![vertex + 2]!),
            ),
          );
          normals.push(normal.x, normal.y, normal.z);
        }
      }
      assertDeformedTriangles(mesh.positions, positions, indices, cofactors);
      const result: IAutoMovieMesh = {
        ...mesh,
        positions,
        normals,
        ...(mesh.physicalVertices === undefined
          ? {}
          : {
              physicalVertices: {
                sources: mesh.physicalVertices.sources.map(
                  (
                    source: IAutoMovieMeshPhysicalSource,
                  ): IAutoMovieMeshPhysicalSource => ({ ...source }),
                ),
                vertices: mesh.physicalVertices.vertices.slice(),
              },
            }),
      };
      if (result.physicalVertices !== undefined)
        AutoMovieEngineMath.resolveMeshPhysicalVertices(result);
      return result;
    };
  }

  /**
   * Index a mesh for repeated axis-aligned depth queries.
   *
   * Finite query coordinates are mesh-local metres. Depth X reads Y/Z, depth Y
   * reads Z/X and depth Z reads X/Y. Covering triangles give the minimum and
   * maximum axial depth, which may be equal on one sheet. A miss returns null.
   * Winding is immaterial, shared edges are included and projections with zero
   * area are skipped. This is a surface envelope.
   *
   * The index copies its triangle coordinates. Later mesh changes leave answers
   * unchanged. Creation rejects malformed triangles or unrepresentable
   * projected area or bounds. A read rejects unrepresentable interpolation.
   *
   * @param mesh Resident surface, copied into the index.
   * @param axis Depth axis.
   * @returns The synchronous depth query.
   */
  export function createMeshDepthSampler(
    mesh: IAutoMovieMesh,
    axis: "x" | "y" | "z",
  ): IAutoMovieCreateMeshDepthSampler.IResult {
    const axes: readonly number[] = {
      x: [1, 2, 0],
      y: [2, 0, 1],
      z: [0, 1, 2],
    }[
      axis
    ];
    const indices: number[] = triangleIndicesOf(mesh, "Depth sampling");
    const triangles: IProjectedTriangle[] = [];
    let minU: number = Infinity;
    let minV: number = Infinity;
    let maxU: number = -Infinity;
    let maxV: number = -Infinity;
    // Plain loops: a callback reading `mesh` would keep the caller's mesh alive
    // in the returned sampler's closure context.
    for (let i: number = 0; i < indices.length; i += 3) {
      const a: number[] = [];
      const b: number[] = [];
      const c: number[] = [];
      for (const component of axes) {
        a.push(mesh.positions[3 * indices[i]! + component]!);
        b.push(mesh.positions[3 * indices[i + 1]! + component]!);
        c.push(mesh.positions[3 * indices[i + 2]! + component]!);
      }
      // Differences and products of finite corners can overflow binary64.
      const edges: IProjectedTriangle["edges"] = [
        b[0]! - a[0]!,
        c[1]! - a[1]!,
        b[1]! - a[1]!,
        c[0]! - a[0]!,
      ];
      const first: number = edges[0]! * edges[1]!;
      const second: number = edges[2]! * edges[3]!;
      const area: number = first - second;
      // Detects overflow of this code's own projected area, not an invalid
      // input, at each operation before infinities can meet.
      if (
        edges.some(AutoMovieEngineMath.overflowsBinary64) ||
        AutoMovieEngineMath.overflowsBinary64(first) ||
        AutoMovieEngineMath.overflowsBinary64(second) ||
        AutoMovieEngineMath.overflowsBinary64(area)
      )
        throw new Error("Projected triangle arithmetic must remain finite.");
      if (area === 0) continue;
      triangles.push({ a, b, c, edges, area });
      minU = Math.min(minU, a[0]!, b[0]!, c[0]!);
      maxU = Math.max(maxU, a[0]!, b[0]!, c[0]!);
      minV = Math.min(minV, a[1]!, b[1]!, c[1]!);
      maxV = Math.max(maxV, a[1]!, b[1]!, c[1]!);
    }
    // Detects overflow of this code's own extent differences, not an invalid
    // input.
    const spanU: number = maxU - minU;
    const spanV: number = maxV - minV;
    if (triangles.length !== 0 && (spanU === Infinity || spanV === Infinity))
      throw new Error("Projected mesh extent must remain finite.");
    const resolution: number = 32;
    function cellU(u: number): number {
      return Math.min(
        resolution - 1,
        Math.floor(resolution * ((u - minU) / spanU)),
      );
    }
    function cellV(v: number): number {
      return Math.min(
        resolution - 1,
        Math.floor(resolution * ((v - minV) / spanV)),
      );
    }
    const bins: (IProjectedTriangle[] | undefined)[] = new Array<
      IProjectedTriangle[] | undefined
    >(resolution * resolution);
    for (const triangle of triangles) {
      const { a, b, c } = triangle;
      const firstU: number = cellU(Math.min(a[0]!, b[0]!, c[0]!));
      const lastU: number = cellU(Math.max(a[0]!, b[0]!, c[0]!));
      const firstV: number = cellV(Math.min(a[1]!, b[1]!, c[1]!));
      const lastV: number = cellV(Math.max(a[1]!, b[1]!, c[1]!));
      for (let u: number = firstU; u <= lastU; u++)
        for (let v: number = firstV; v <= lastV; v++)
          (bins[u * resolution + v] ??= []).push(triangle);
    }
    return (
      u: number,
      v: number,
    ): IAutoMovieCreateMeshDepthSampler.IDepthRange | null => {
      if (u < minU || u > maxU || v < minV || v > maxV) return null;
      let minimum: number = Infinity;
      let maximum: number = -Infinity;
      const bin: IProjectedTriangle[] | undefined =
        bins[cellU(u) * resolution + cellV(v)];
      if (bin === undefined) return null;
      for (const { a, b, c, edges, area } of bin) {
        // Coordinate differences stay inside the finite projected extent.
        const du: number = u - a[0]!;
        const dv: number = v - a[1]!;
        const products: readonly number[] = [
          du * edges[1],
          dv * edges[3],
          edges[0] * dv,
          edges[2] * du,
        ];
        // Detects overflow of this code's own barycentric products, not an
        // invalid input, before opposite infinities can meet.
        if (products.some(AutoMovieEngineMath.overflowsBinary64))
          throw new Error("Projected depth interpolation must remain finite.");
        const beta: number = (products[0]! - products[1]!) / area;
        const gamma: number = (products[2]! - products[3]!) / area;
        // Detects overflow of this code's own barycentric weights, not an
        // invalid input.
        if (
          AutoMovieEngineMath.overflowsBinary64(beta) ||
          AutoMovieEngineMath.overflowsBinary64(gamma)
        )
          throw new Error("Projected depth interpolation must remain finite.");
        const sum: number = beta + gamma;
        if (beta < -1e-10 || gamma < -1e-10 || sum > 1 + 1e-10) continue;
        const terms: readonly number[] = [
          a[2]! * (1 - beta - gamma),
          b[2]! * beta,
          c[2]! * gamma,
        ];
        const depth: number = terms[0]! + terms[1]! + terms[2]!;
        // Detects overflow of this code's own interpolation, not an invalid
        // input, including a term that overflowed before the sum.
        if (
          terms.some(AutoMovieEngineMath.overflowsBinary64) ||
          AutoMovieEngineMath.overflowsBinary64(depth)
        )
          throw new Error("Interpolated surface depth must remain finite.");
        minimum = Math.min(minimum, depth);
        maximum = Math.max(maximum, depth);
      }
      return minimum === Infinity ? null : { minimum, maximum };
    };
  }

  /**
   * Index a copied triangle mesh for repeated ray queries.
   *
   * Each ray takes a finite XYZ origin in mesh-local metres and a finite,
   * nonzero direction. The direction is normalized, including when its raw norm
   * is subnormal or exceeds binary64. Hit travel is in metres and uses the
   * closed interval from a finite nonnegative minimum (default 0) to the
   * maximum. Use positive infinity for an unbounded maximum.
   *
   * The caller may exclude original triangle ordinals. Nearest hit returns the
   * lowest ordinal among equal travels. A miss returns null through the nearest
   * operations and false through blocked. Winding is immaterial and shared
   * edges qualify for either neighbour.
   *
   * The index splits triangles by the median along the widest centroid axis,
   * following PBRT v3's EqualCounts build. Each query owns its traversal stack
   * and reads the prepared bounds and edges.
   *
   * @param mesh Resident triangle mesh in local metres, copied into the index.
   * @returns Nearest travel, attributed hit and blocked reads over one index.
   * @throws Error for malformed geometry or ray queries, or unrepresentable
   *   triangle intersection arithmetic.
   * @see https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/accelerators/bvh.cpp#L294
   * @see https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/accelerators/bvh.cpp#L662
   */
  export function createMeshRayCaster(
    mesh: IAutoMovieMesh,
  ): IAutoMovieMeshRayCaster {
    const indices: number[] = triangleIndicesOf(
      mesh,
      "Ray casting (complete triangle buffers)",
    );
    const count: number = indices.length / 3;
    const tree: IRayHierarchy = buildRayHierarchy(mesh.positions, indices);
    const { box, leftChild, rightChild, first, span, order, edge } = tree;
    // A median split halves the range rounded up. Depth-first traversal needs
    // room for the root and at most one pending sibling per descent.
    const stackCapacity: number = 1 + Math.ceil(Math.log2(Math.max(1, count)));
    function cast(
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum: number | undefined,
      any: boolean,
      options?: IAutoMovieMeshRayQueryOptions,
    ): IAutoMovieMeshRayHit | null {
      const minimumTravel: number = minimum === undefined ? 0 : minimum;
      if (
        origin.length !== 3 ||
        direction.length !== 3 ||
        (direction[0] === 0 && direction[1] === 0 && direction[2] === 0) ||
        minimumTravel < 0 ||
        minimumTravel > maximum
      )
        throw new Error(
          "A ray needs a three-coordinate origin, a nonzero direction and 0 <= minimum <= maximum.",
        );
      const length: number = Math.hypot(
        direction[0]!,
        direction[1]!,
        direction[2]!,
      );
      const excluded: ReadonlySet<number> | undefined =
        options?.excludedTriangles;
      if (excluded !== undefined)
        for (const triangle of excluded)
          if (triangle < 0 || triangle >= count)
            throw new Error(
              "Ray exclusions must address original triangles of this mesh.",
            );
      if (count === 0) return null;
      const ox: number = origin[0]!;
      const oy: number = origin[1]!;
      const oz: number = origin[2]!;
      let dx: number = direction[0]! / length;
      let dy: number = direction[1]! / length;
      let dz: number = direction[2]! / length;
      if (
        AutoMovieEngineMath.overflowsBinary64(length) ||
        length < 2 ** -1022
      ) {
        // Binary64's smallest normal marks a representation regime, not an
        // admitted direction range: scale so one component has magnitude one.
        const scale: number = Math.max(
          Math.abs(direction[0]!),
          Math.abs(direction[1]!),
          Math.abs(direction[2]!),
        );
        const x: number = direction[0]! / scale;
        const y: number = direction[1]! / scale;
        const z: number = direction[2]! / scale;
        const scaledLength: number = Math.hypot(x, y, z);
        dx = x / scaledLength;
        dy = y / scaledLength;
        dz = z / scaledLength;
      }
      const ix: number = 1 / dx;
      const iy: number = 1 / dy;
      const iz: number = 1 / dz;
      let best: number = maximum;
      let bestTriangle: number = Infinity;
      let found: boolean = false;
      const stack: number[] = new Array<number>(stackCapacity);
      let top: number = 0;
      stack[top++] = 0;
      while (top > 0) {
        const node: number = stack[--top]!;
        const b: number = 6 * node;
        // Slab test; a zero direction component leaves its slab unbounded
        // when the origin lies within it and empty otherwise.
        let t0: number = minimumTravel;
        let t1: number = best;
        if (dx === 0) {
          if (ox < box[b]! || ox > box[b + 3]!) continue;
        } else {
          let a: number = slabTravel(box[b]!, ox, ix, dx);
          let c: number = slabTravel(box[b + 3]!, ox, ix, dx);
          if (a > c) [a, c] = [c, a];
          if (a > t0) t0 = a;
          if (c < t1) t1 = c;
        }
        if (dy === 0) {
          if (oy < box[b + 1]! || oy > box[b + 4]!) continue;
        } else {
          let a: number = slabTravel(box[b + 1]!, oy, iy, dy);
          let c: number = slabTravel(box[b + 4]!, oy, iy, dy);
          if (a > c) [a, c] = [c, a];
          if (a > t0) t0 = a;
          if (c < t1) t1 = c;
        }
        if (dz === 0) {
          if (oz < box[b + 2]! || oz > box[b + 5]!) continue;
        } else {
          let a: number = slabTravel(box[b + 2]!, oz, iz, dz);
          let c: number = slabTravel(box[b + 5]!, oz, iz, dz);
          if (a > c) [a, c] = [c, a];
          if (a > t0) t0 = a;
          if (c < t1) t1 = c;
        }
        if (t0 > t1) continue;
        if (leftChild[node]! >= 0) {
          stack[top++] = leftChild[node]!;
          stack[top++] = rightChild[node]!;
          continue;
        }
        const end: number = first[node]! + span[node]!;
        for (let i: number = first[node]!; i < end; ++i) {
          const ordinal: number = order[i]!;
          if (excluded?.has(ordinal)) continue;
          const c: number = 9 * i;
          const e1x: number = edge[c + 3]!;
          const e1y: number = edge[c + 4]!;
          const e1z: number = edge[c + 5]!;
          const e2x: number = edge[c + 6]!;
          const e2y: number = edge[c + 7]!;
          const e2z: number = edge[c + 8]!;
          // A unit direction times a finite edge stays finite, so only these
          // differences can overflow. Every later product or difference is
          // tested before it can meet an opposite infinity.
          const px: number = dy * e2z - dz * e2y;
          const py: number = dz * e2x - dx * e2z;
          const pz: number = dx * e2y - dy * e2x;
          assertRayTrial(px, py, pz, ordinal);
          const ex: number = e1x * px;
          const ey: number = e1y * py;
          const ez: number = e1z * pz;
          assertRayTrial(ex, ey, ez, ordinal);
          const det: number = ex + ey + ez;
          assertRayTrial(det, 0, 0, ordinal);
          if (det > -1e-18 && det < 1e-18) continue;
          const inv: number = 1 / det;
          const sx: number = ox - edge[c]!;
          const sy: number = oy - edge[c + 1]!;
          const sz: number = oz - edge[c + 2]!;
          assertRayTrial(sx, sy, sz, ordinal);
          const ux: number = sx * px;
          const uy: number = sy * py;
          const uz: number = sz * pz;
          assertRayTrial(ux, uy, uz, ordinal);
          const u: number = (ux + uy + uz) * inv;
          assertRayTrial(u, 0, 0, ordinal);
          if (u < 0 || u > 1) continue;
          const syz: number = sy * e1z;
          const szy: number = sz * e1y;
          const szx: number = sz * e1x;
          assertRayTrial(syz, szy, szx, ordinal);
          const sxz: number = sx * e1z;
          const sxy: number = sx * e1y;
          const syx: number = sy * e1x;
          assertRayTrial(sxz, sxy, syx, ordinal);
          const qx: number = syz - szy;
          const qy: number = szx - sxz;
          const qz: number = sxy - syx;
          assertRayTrial(qx, qy, qz, ordinal);
          const v: number = (dx * qx + dy * qy + dz * qz) * inv;
          assertRayTrial(v, 0, 0, ordinal);
          if (v < 0 || u + v > 1) continue;
          const hx: number = e2x * qx;
          const hy: number = e2y * qy;
          const hz: number = e2z * qz;
          assertRayTrial(hx, hy, hz, ordinal);
          const hit: number = (hx + hy + hz) * inv;
          assertRayTrial(hit, 0, 0, ordinal);
          if (hit < minimumTravel || hit > best) continue;
          // Every admitted equal hit is visited, so the attributed triangle is
          // the lowest original ordinal and `best` keeps the raw computed zero.
          if (hit < best) bestTriangle = ordinal;
          else bestTriangle = Math.min(bestTriangle, ordinal);
          best = hit;
          found = true;
          if (any) return { distance: best, triangle: bestTriangle };
        }
      }
      return found ? { distance: best, triangle: bestTriangle } : null;
    }
    return {
      nearest: (
        origin: readonly number[],
        direction: readonly number[],
        maximum: number,
        minimum?: number,
        options?: IAutoMovieMeshRayQueryOptions,
      ): number | null =>
        cast(origin, direction, maximum, minimum, false, options)?.distance ??
        null,
      nearestHit: (
        origin: readonly number[],
        direction: readonly number[],
        maximum: number,
        minimum?: number,
        options?: IAutoMovieMeshRayQueryOptions,
      ): IAutoMovieMeshRayHit | null =>
        cast(origin, direction, maximum, minimum, false, options),
      blocked: (
        origin: readonly number[],
        direction: readonly number[],
        maximum: number,
        minimum?: number,
        options?: IAutoMovieMeshRayQueryOptions,
      ): boolean =>
        cast(origin, direction, maximum, minimum, true, options) !== null,
    };
  }

  /**
   * Compile conservative whole-feature separation against a copied resident
   * mesh.
   *
   * The snapshot uses source binary64 coordinates by default. Float32 mode
   * rounds the measured coordinates but preserves the source attachment seats.
   * Original triangle ordinals remain visible in results. Open, disconnected or
   * degenerate triangle sets can serve as the resident surface.
   *
   * A query supplies a nonempty finite XYZ vertex run in the same metre frame,
   * a finite nonnegative clearance and a caller-owned nonnegative safe integer
   * work budget. Certification applies to the convex hull of the feature.
   * Positive clearance needs that full separation. Zero needs strict separation
   * or the declared attachment proof for a canonical fan.
   *
   * Full measurement returns a target-capped lower bound and attachments. The
   * decision read stops when a triangle refutes the target.
   *
   * @param mesh Resident mesh, copied into the selected representation.
   * @param representation Source coordinates or Float32 coordinates.
   * @returns Full separation and early decision reads.
   * @throws Error for malformed geometry, unrepresentable Float32 coordinates,
   *   negative clearance or budget, or exhausted required work.
   */
  export function createMeshSeparationQuery(
    mesh: IAutoMovieMesh,
    representation: "source" | "float32" = "source",
  ): IAutoMovieMeshSeparationQuery {
    const indices: number[] = triangleIndicesOf(mesh, "Mesh separation");
    if (indices.length === 0)
      throw new Error("Mesh separation requires a nonempty resident surface.");
    function represent(p: IAutoMovieVector3): IAutoMovieVector3 {
      return representation === "float32"
        ? { x: Math.fround(p.x), y: Math.fround(p.y), z: Math.fround(p.z) }
        : { ...p };
    }
    const triangles: IResidentTriangle[] = [];
    for (let at: number = 0; at < indices.length; at += 3) {
      // A loop, not a callback, so the query's closure never captures `mesh`.
      const reference: IAutoMovieVector3[] = [];
      for (const id of indices.slice(at, at + 3))
        reference.push({
          x: mesh.positions[3 * id]!,
          y: mesh.positions[3 * id + 1]!,
          z: mesh.positions[3 * id + 2]!,
        });
      const vertices: IAutoMovieVector3[] = reference.map(represent);
      // Float32 rounding of a finite binary64 coordinate can overflow.
      if (representation === "float32" && !vertices.every(finiteVertex))
        throw new Error("Mesh separation needs represented resident vertices.");
      const low: number[] = AXES.map((axis: "x" | "y" | "z"): number =>
        Math.min(vertices[0]![axis], vertices[1]![axis], vertices[2]![axis]),
      );
      const high: number[] = AXES.map((axis: "x" | "y" | "z"): number =>
        Math.max(vertices[0]![axis], vertices[1]![axis], vertices[2]![axis]),
      );
      triangles.push({
        id: at / 3,
        vertices,
        reference,
        low,
        high,
        centre: low.map(
          (value: number, axis: number): number => value / 2 + high[axis]! / 2,
        ),
      });
    }
    const root: IPreparedSeparationNode = prepareSeparationNode(
      buildMeshQueryHierarchy(triangles.slice()),
    );
    // One walk serves both operations; `refute` only ends it once the decision
    // is settled, so the two never compute certification differently.
    function walk(
      vertices: readonly IAutoMovieVector3[],
      options: IAutoMovieMeshSeparationOptions,
      refute: boolean,
    ): IAutoMovieMeshSeparationResult {
      if (vertices.length === 0)
        throw new Error("Mesh separation needs a nonempty query vertex run.");
      const clearance: number = options.clearance;
      if (clearance < 0)
        throw new Error(
          "Mesh separation needs a nonnegative requested clearance.",
        );
      if (options.budget.remaining < 0)
        throw new Error("Mesh separation needs a nonnegative shared budget.");
      // Any positive represented lower bound suffices for strict-zero admission.
      // MIN_VALUE is the first such value, not a spatial tolerance or gap reduction.
      const sufficient: number = clearance === 0 ? Number.MIN_VALUE : clearance;
      let lowerBound: number = sufficient;
      let triangle: number = -1;
      let examined: number = 0;
      function spend(): void {
        if (options.budget.remaining === 0)
          throw new Error(
            "Mesh separation exhausted its shared geometry budget.",
          );
        options.budget.remaining--;
        examined++;
      }
      const allowed: Set<number> = new Set();
      const attachmentCaps: IAutoMovieMeshAttachmentCap[] = [];
      if (options.attachment !== undefined) {
        const metadata: IAutoMovieMeshSeparationAttachment = options.attachment;
        if (
          clearance !== 0 ||
          vertices.length !== 3 ||
          metadata.supports.length === 0 ||
          !metadata.supports.includes(metadata.triangle)
        )
          throw new Error(
            "Mesh attachment requires canonical source triangle, weights and complete support metadata at zero clearance.",
          );
        const primary: IResidentTriangle | undefined =
          triangles[metadata.triangle];
        if (primary === undefined)
          throw new Error("Mesh attachment source triangle is not resident.");
        spend();
        const expected: IAutoMovieVector3 = represent(
          AutoMovieEngineMath.interpolateTrianglePoint(
            primary.reference,
            metadata.weights,
          ),
        );
        const root: IAutoMovieVector3 = vertices[0]!;
        if (
          root.x !== expected.x ||
          root.y !== expected.y ||
          root.z !== expected.z
        )
          throw new Error(
            "Mesh attachment root differs from its canonical source seat representation.",
          );
        const support: IAutoMovieVector3[] = primary.reference.filter(
          (_corner: IAutoMovieVector3, at: number): boolean =>
            metadata.weights[at]! > 0,
        );
        for (const id of metadata.supports) {
          const host: IResidentTriangle | undefined = triangles[id];
          if (
            host === undefined ||
            !support.every((p: IAutoMovieVector3): boolean =>
              host.reference.some(
                (v: IAutoMovieVector3): boolean =>
                  p.x === v.x && p.y === v.y && p.z === v.z,
              ),
            )
          )
            throw new Error(
              "Mesh attachment support is not incident on its original sampler feature.",
            );
          spend();
          const proof: IAutoMovieTriangleAttachmentContactBound =
            boundTriangleAttachmentContact(vertices, host.vertices);
          if (!proof.proved)
            return {
              certified: false,
              lowerBound: 0,
              triangle: id,
              examined,
              attachmentCaps,
            };
          allowed.add(id);
          attachmentCaps.push({ triangle: id, cap: proof.cap });
        }
      }
      function visit(node: IPreparedSeparationNode): void {
        if (refute && lowerBound < sufficient) return;
        spend();
        for (const direction of UNIT_AXES) {
          const gap: number = boundProjectionSeparation(
            vertices,
            node.corners,
            direction,
          );
          // lowerBound starts at the target and only decreases. A box that
          // already proves the captured target cannot lower that global minimum.
          if (gap > 0 && gap >= clearance) return;
        }
        if (node.type === "leaf") {
          for (const t of node.triangles) {
            if (allowed.has(t.id)) continue;
            spend();
            const bound: number = boundConvexSeparation(
              vertices,
              t.vertices,
              sufficient,
              spend,
            );
            if (
              bound < lowerBound ||
              (bound === lowerBound && triangle !== -1 && t.id < triangle)
            ) {
              lowerBound = bound;
              triangle = t.id;
              if (refute && lowerBound < sufficient) return;
            }
          }
        } else {
          visit(node.left);
          visit(node.right);
        }
      }
      visit(root);
      return {
        certified: lowerBound > 0 && lowerBound >= clearance,
        lowerBound: options.attachment === undefined ? lowerBound : 0,
        triangle,
        examined,
        attachmentCaps,
      };
    }
    return Object.assign(
      (
        vertices: readonly IAutoMovieVector3[],
        options: IAutoMovieMeshSeparationOptions,
      ): IAutoMovieMeshSeparationResult => walk(vertices, options, false),
      {
        separated: (
          vertices: readonly IAutoMovieVector3[],
          options: IAutoMovieMeshSeparationOptions,
        ): IAutoMovieMeshSeparationVerdict => {
          const result: IAutoMovieMeshSeparationResult = walk(
            vertices,
            options,
            true,
          );
          return {
            certified: result.certified,
            witness: result.certified ? -1 : result.triangle,
          };
        },
      },
    );
  }

  /**
   * Read nearest oriented surface distance from a copied triangle mesh.
   *
   * Closed mode is the default and requires paired, oppositely directed edges.
   * Open mode also allows rim edges. Both admit positions and connected vertex
   * fans, welding exact-coordinate copies. The caller supplies the outward
   * orientation and embedded geometry needed for a volume reading.
   *
   * A query takes three finite mesh-local metre coordinates. The nearest
   * feature's pseudonormal determines the sign. Equal distances select the
   * lowest original triangle ordinal. Open rim features carry a boundary flag.
   * The previous winner may seed a later query as a pruning bound.
   *
   * @param mesh Oriented triangle surface to snapshot.
   * @param options Boundary mode, closed by default.
   * @returns A nearest-point, normal, signed distance and feature query.
   * @throws Error for unsupported modes, malformed surfaces or points, and
   *   unrepresentable distance arithmetic.
   */
  export function createSignedMeshQuery(
    mesh: IAutoMovieMesh,
    options?: IAutoMovieSignedMeshQueryOptions,
  ): (point: readonly number[]) => IAutoMovieSignedMeshQueryHit {
    const boundary: IAutoMovieSignedMeshQueryOptions["boundary"] =
      options?.boundary;
    const indices: number[] = triangleIndicesOf(mesh, "Signed mesh queries");
    if (indices.length === 0)
      throw new Error("Signed mesh queries need a nonempty surface.");
    const positions: number[] = mesh.positions.slice();
    const identities: Map<string, number> = new Map();
    const vertices: number[] = [];
    for (let at: number = 0; at < positions.length; at += 3) {
      const key: string = `${positions[at]},${positions[at + 1]},${positions[at + 2]}`;
      let identity: number | undefined = identities.get(key);
      if (identity === undefined) {
        identity = identities.size;
        identities.set(key, identity);
      }
      vertices.push(identity);
    }
    const vertexNormals: ISignedMeshNormal[] = Array.from(
      { length: identities.size },
      (): ISignedMeshNormal => ({ raw: [0, 0, 0], unit: [] }),
    );
    const links: Map<number, Set<number>>[] = Array.from(
      { length: identities.size },
      (): Map<number, Set<number>> => new Map(),
    );
    const edges: Map<number | string, IEdge> = new Map();
    const edgeKey: (from: number, to: number) => number | string =
      AutoMovieEngineMath.createMeshEdgeKey(identities.size);
    const triangles: ITriangle[] = [];
    for (let at: number = 0; at < indices.length; at += 3) {
      // A loop keeps `vertices` and `positions` out of the query's closure.
      const source: number[] = indices.slice(at, at + 3);
      const ids: number[] = [];
      const points: number[][] = [];
      for (const id of source) {
        ids.push(vertices[id]!);
        points.push(positions.slice(3 * id, 3 * id + 3));
      }
      const a: number[] = points[0]!;
      const b: number[] = points[1]!;
      const c: number[] = points[2]!;
      const ab: number[] = subtract(b, a);
      const ac: number[] = subtract(c, a);
      const normal: number[] = unit(cross(ab, ac));
      const aa: number = dot(ab, ab);
      const bb: number = dot(ac, ac);
      const abac: number = dot(ab, ac);
      const spans: number = aa * bb;
      const shared: number = abac * abac;
      const determinant: number = spans - shared;
      // Detects overflow of this code's own Gram products, whose difference
      // would otherwise be unreadable.
      if (
        AutoMovieEngineMath.overflowsBinary64(spans) ||
        AutoMovieEngineMath.overflowsBinary64(shared) ||
        determinant <= 0 ||
        AutoMovieEngineMath.overflowsBinary64(determinant)
      )
        throw new Error(
          `Signed mesh triangle arithmetic must have positive rank without overflow: triangle ${at / 3}, vertices ${source.join(",")}, determinant ${determinant}, points ${JSON.stringify(points)}.`,
        );
      const segments: ITriangleSegment[] = [];
      for (let corner: number = 0; corner < 3; corner++) {
        const next: number = (corner + 1) % 3;
        const previous: number = (corner + 2) % 3;
        const from: number = ids[corner]!;
        const to: number = ids[next]!;
        const direction: number[] = subtract(points[next]!, points[corner]!);
        const u: number[] = unit(direction);
        const v: number[] = unit(subtract(points[previous]!, points[corner]!));
        const angle: number = Math.atan2(Math.hypot(...cross(u, v)), dot(u, v));
        for (let axis: number = 0; axis < 3; axis++)
          vertexNormals[from]!.raw[axis] += normal[axis]! * angle;
        // The vertex link maps each neighbour to those across an incident face.
        const before: number = ids[previous]!;
        const link: Map<number, Set<number>> = links[from]!;
        link.set(to, (link.get(to) ?? new Set<number>()).add(before));
        link.set(before, (link.get(before) ?? new Set<number>()).add(to));
        const key: number | string = edgeKey(
          Math.min(from, to),
          Math.max(from, to),
        );
        let edge: IEdge | undefined = edges.get(key);
        if (edge === undefined) {
          edge = {
            low: Math.min(from, to),
            high: Math.max(from, to),
            normal: { raw: [0, 0, 0], unit: [] },
            count: 0,
            balance: 0,
          };
          edges.set(key, edge);
        }
        for (let axis: number = 0; axis < 3; axis++)
          edge.normal.raw[axis] += normal[axis]!;
        edge.count++;
        edge.balance += from < to ? 1 : -1;
        segments.push({
          from,
          to,
          point: points[corner]!,
          direction,
          length2: dot(direction, direction),
          edge,
        });
      }
      const low: number[] = a.map((value: number, axis: number): number =>
        Math.min(value, b[axis]!, c[axis]!),
      );
      const high: number[] = a.map((value: number, axis: number): number =>
        Math.max(value, b[axis]!, c[axis]!),
      );
      triangles.push({
        id: at / 3,
        a,
        ab,
        ac,
        normal: { raw: normal, unit: unit(normal) },
        aa,
        bb,
        abac,
        determinant,
        segments,
        low,
        high,
        centre: low.map(
          (value: number, axis: number): number => value / 2 + high[axis]! / 2,
        ),
      });
    }
    const open: boolean = boundary === "open";
    const rim: Set<number> = new Set();
    for (const edge of edges.values()) {
      if (
        edge.count > 2 ||
        (edge.count === 2 && edge.balance !== 0) ||
        (edge.count === 1 && !open)
      )
        throw new Error(
          open
            ? "Signed sheet queries require singly or oppositely paired edges."
            : "Signed mesh queries require paired oppositely wound edges.",
        );
      edge.normal.unit = unit(edge.normal.raw);
      if (edge.count === 1) rim.add(edge.low).add(edge.high);
    }
    links.forEach((link: Map<number, Set<number>>, vertex: number): void => {
      if (link.size === 0) return;
      const visited: Set<number> = new Set();
      const pending: number[] = [link.keys().next().value!];
      while (pending.length > 0) {
        const next: number = pending.pop()!;
        if (visited.has(next)) continue;
        visited.add(next);
        // Paired opposite edges already establish degree two in this link.
        pending.push(...link.get(next)!);
      }
      if (visited.size !== link.size)
        throw new Error(
          "A signed mesh vertex cannot join disconnected surface fans.",
        );
      const normal: ISignedMeshNormal = vertexNormals[vertex]!;
      normal.unit = unit(normal.raw);
    });
    const root: IAutoMovieMeshQueryHierarchy<ITriangle> =
      buildMeshQueryHierarchy(triangles);
    let recent: ITriangle | undefined;
    return (point: readonly number[]): IAutoMovieSignedMeshQueryHit => {
      if (point.length !== 3)
        throw new Error("Signed mesh queries require XYZ coordinates.");
      let extent2: number = 0;
      for (let axis: number = 0; axis < 3; axis++)
        extent2 +=
          Math.max(
            Math.abs(point[axis]! - root.low[axis]!),
            Math.abs(point[axis]! - root.high[axis]!),
          ) ** 2;
      // A finite query far from the mesh can overflow its squared extent.
      if (extent2 === Infinity)
        throw new Error("Signed mesh query arithmetic must remain finite.");
      const best: IBest = {
        seed: recent,
        hit: undefined,
        point: [0, 0, 0],
        normal: undefined,
        distance2: Infinity,
        triangle: Infinity,
        feature: "face",
        boundary: false,
      };
      if (recent !== undefined)
        consider(point, recent, vertexNormals, rim, best);
      createSignedMeshQueryVisit(
        root,
        boundMeshQueryPoint(root, point),
        point,
        vertexNormals,
        rim,
        best,
      );
      const distance: number = Math.sqrt(best.distance2);
      const normal: ISignedMeshNormal | undefined = best.normal;
      const signedDistance: number =
        normal === undefined
          ? Infinity
          : Math.sign(dot(subtract(point, best.point), normal.raw)) * distance;
      // The infinity tests detect overflow of this code's own distance, not an
      // invalid input.
      if (
        best.hit === undefined ||
        normal === undefined ||
        distance === Infinity ||
        AutoMovieEngineMath.overflowsBinary64(signedDistance)
      )
        throw new Error("Signed mesh query arithmetic must remain finite.");
      recent = best.hit;
      return {
        point: best.point.slice(),
        normal: normal.unit.slice(),
        distance,
        signedDistance,
        triangle: best.triangle,
        feature: best.feature,
        boundary: best.boundary,
      };
    };
  }

  /**
   * Prepare fixed half-plane directions for independent changing-offset
   * queries. Copy the admitted unit normals and compute every exact nonparallel
   * pair once. A successful polygon supplies only a cyclic active-edge seed.
   * Its next intersections must satisfy every current inequality before that
   * seed can be reused; otherwise full pair enumeration replaces it. Bounded
   * active normals and feasible cyclic corners prove the seed polygon equals
   * the intersection. Every tight nonparallel pair still receives the
   * weak-direction check. A conservative fixed-normal range certificate admits
   * lazy coordinates only when every pair is finite; uncertified offsets retain
   * full preflight. Offsets and output vertices are never cached or shared
   * between queries. Callers bound the plane population and supply bounded
   * section charts.
   */
  export function createSupportSectionQuery(
    input: IAutoMovieCreateSupportSectionQuery.IInput,
  ): IAutoMovieCreateSupportSectionQuery.IResult {
    const normals: [number, number][] = input.normals.map(
      (normal: readonly [number, number]): [number, number] => [
        normal[0],
        normal[1],
      ],
    );
    const minimumDirectionSine: number = input.minimumDirectionSine;
    const normalAngles: number[] = normals.map(
      ([x, z]: [number, number]): number => Math.atan2(z, x),
    );
    const pairs: ICreateSupportSectionQueryPair[] = [];
    for (let i: number = 0; i < normals.length; i++)
      for (let j: number = i + 1; j < normals.length; j++) {
        const a: readonly [number, number] = normals[i],
          b: readonly [number, number] = normals[j];
        const determinant: number = AutoMovieEngineMath.determinantMatrix3([
          a[0],
          a[1],
          0,
          b[0],
          b[1],
          0,
          0,
          0,
          1,
        ]);
        if (determinant !== 0)
          pairs.push({
            i,
            j,
            determinant,
            determinantSquared: determinant ** 2,
            residualSign: -Math.sign(determinant),
            weak: Math.abs(determinant) < minimumDirectionSine,
          });
      }
    const pairIndices: (number | undefined)[][] = Array.from(
      { length: normals.length },
      (): (number | undefined)[] => new Array(normals.length),
    );
    for (let index: number = 0; index < pairs.length; index++)
      pairIndices[pairs[index].i][pairs[index].j] = index;
    const normalScale: number = Math.max(
      1,
      ...normals.flatMap((normal: [number, number]): number[] =>
        normal.map(Math.abs),
      ),
    );
    // If |h| <= (MAX / 16 / C) min(1, |d|), both products, their
    // difference and division by d remain finite with rounding headroom.
    // An unprovable bound merely falls back to the original full preflight.
    const finiteOffsetLimit: number = pairs.reduce(
      (limit: number, pair: (typeof pairs)[number]): number =>
        Math.min(
          limit,
          (Number.MAX_VALUE / 16 / normalScale) *
            Math.min(1, Math.abs(pair.determinant)),
        ),
      Number.MAX_VALUE,
    );
    let previous: number[] | undefined;
    return (
      offsets: readonly number[],
    ): {
      pair: [number, number];
      tight: number[];
      point: [number, number];
    }[] => {
      const vertices: Map<string, ICreateSupportSectionQueryVerticesEntry> =
        new Map();
      const scale: number = Math.max(...offsets.map(Math.abs));
      const coordinates: Float64Array = new Float64Array(2 * pairs.length);
      const computed: Uint8Array = new Uint8Array(pairs.length);
      function coordinate(index: number): void {
        if (computed[index]) return;
        const pair: (typeof pairs)[number] = pairs[index];
        const a: readonly [number, number] = normals[pair.i],
          b: readonly [number, number] = normals[pair.j];
        const x: number =
          (offsets[pair.i] * b[1] - a[1] * offsets[pair.j]) / pair.determinant;
        const z: number =
          (a[0] * offsets[pair.j] - offsets[pair.i] * b[0]) / pair.determinant;
        // A near-parallel pair's tiny determinant can overflow its quotient.
        if (
          AutoMovieEngineMath.overflowsBinary64(x) ||
          AutoMovieEngineMath.overflowsBinary64(z)
        )
          throw new Error(
            "overflowed-support-intersection: chart exceeds binary64 coordinates",
          );
        coordinates[2 * index] = x;
        coordinates[2 * index + 1] = z;
        computed[index] = 1;
      }
      if (finiteOffsetLimit <= 0 || scale > finiteOffsetLimit)
        for (let index: number = 0; index < pairs.length; index++)
          coordinate(index);
      function evaluate(
        index: number,
      ): ICreateSupportSectionQueryEvaluateResult | undefined {
        coordinate(index);
        const pair: (typeof pairs)[number] = pairs[index];
        const { i, j, determinantSquared, residualSign }: typeof pair = pair;
        const a: readonly [number, number] = normals[i],
          b: readonly [number, number] = normals[j];
        const x: number = coordinates[2 * index],
          z: number = coordinates[2 * index + 1];
        const epsilon: number =
          (512 * Number.EPSILON * Math.max(scale, Math.abs(x), Math.abs(z))) /
          determinantSquared;
        let tight: number[] | undefined;
        let feasible: boolean = true;
        for (let k: number = 0; k < normals.length; k++) {
          if (k === i || k === j) continue;
          const residual: number =
            normals[k][0] * x + normals[k][1] * z - offsets[k];
          const sign: number =
            Math.abs(residual) > epsilon
              ? Math.sign(residual)
              : residualSign *
                Math.sign(
                  AutoMovieEngineMath.determinantMatrix3([
                    a[0],
                    a[1],
                    offsets[i],
                    b[0],
                    b[1],
                    offsets[j],
                    normals[k][0],
                    normals[k][1],
                    offsets[k],
                  ]),
                );
          if (sign > 0) {
            feasible = false;
            break;
          }
          if (sign === 0) {
            tight ??= [i, j];
            tight.push(k);
          }
        }
        if (!feasible) return undefined;
        tight ??= [i, j];
        tight.sort((a: number, b: number): number => a - b);
        let canonical: number = index;
        for (let first: number = 0; first < tight.length; first++)
          for (
            let second: number = first + 1;
            second < tight.length;
            second++
          ) {
            const candidate: number | undefined =
              pairIndices[tight[first]][tight[second]];
            if (candidate === undefined) continue;
            if (pairs[candidate].weak)
              throw new Error(
                "weak-support-boundary: feasible plane pair is unresolved",
              );
            canonical = Math.min(canonical, candidate);
          }
        coordinate(canonical);
        return {
          pair: [pairs[canonical].i, pairs[canonical].j],
          tight,
          point: [coordinates[2 * canonical], coordinates[2 * canonical + 1]],
        };
      }
      let seedFeasible: boolean = previous !== undefined;
      if (previous)
        for (const index of previous) {
          const vertex: ReturnType<typeof evaluate> = evaluate(index);
          if (vertex === undefined) {
            seedFeasible = false;
            break;
          }
          vertices.set(vertex.tight.join(":"), vertex);
        }
      if (!seedFeasible || vertices.size < 3) {
        seedFeasible = false;
        vertices.clear();
        for (let index: number = 0; index < pairs.length; index++) {
          const vertex: ReturnType<typeof evaluate> = evaluate(index);
          if (vertex !== undefined)
            vertices.set(vertex.tight.join(":"), vertex);
        }
      }
      const result: ReturnType<IAutoMovieCreateSupportSectionQuery.IResult> = [
        ...vertices.values(),
      ].sort(
        (a: (typeof result)[number], b: (typeof result)[number]): number =>
          pairIndices[a.pair[0]][a.pair[1]]! -
          pairIndices[b.pair[0]][b.pair[1]]!,
      );
      if (result.length < 3)
        throw new Error(
          "unsupported-support-section: positive-area polygon required",
        );
      const centre: [number, number] = result.reduce(
        (
          sum: [number, number],
          vertex: (typeof result)[number],
        ): [number, number] => [
          sum[0] + vertex.point[0] / result.length,
          sum[1] + vertex.point[1] / result.length,
        ],
        [0, 0],
      );
      result.sort(
        (a: (typeof result)[number], b: (typeof result)[number]): number =>
          Math.atan2(a.point[1] - centre[1], a.point[0] - centre[0]) -
          Math.atan2(b.point[1] - centre[1], b.point[0] - centre[0]),
      );
      let area: number = 0;
      for (let i: number = 0; i < result.length; i++) {
        const a: [number, number] = result[i].point;
        const b: [number, number] = result[(i + 1) % result.length].point;
        area +=
          (a[0] - centre[0]) * (b[1] - centre[1]) -
          (a[1] - centre[1]) * (b[0] - centre[0]);
      }
      if (area <= 0 || AutoMovieEngineMath.overflowsBinary64(area))
        throw new Error("unsupported-support-section: unresolved signed area");
      // With distinct feasible corners, the same bounded cyclic edge system still
      // owns the polygon. Only a collapse or full search requires a new seed.
      if (seedFeasible && result.length === previous!.length) return result;
      const faces: (number | undefined)[] = result.map(
        (vertex: (typeof result)[number], index: number): number | undefined =>
          vertex.tight.find((plane: number): boolean =>
            result[(index + 1) % result.length].tight.includes(plane),
          ),
      );
      const seed: (number | undefined)[] = faces.map(
        (face: number | undefined, index: number): number | undefined => {
          const before: number | undefined =
            faces[(index + faces.length - 1) % faces.length];
          return before === undefined || face === undefined
            ? undefined
            : pairIndices[Math.min(before, face)][Math.max(before, face)];
        },
      );
      const angles: number[] = faces
        .flatMap((face: number | undefined): number[] =>
          face === undefined ? [] : [face],
        )
        .map((face: number): number => normalAngles[face])
        .sort((a: number, b: number): number => a - b);
      const bounded: boolean = angles.every(
        (angle: number, index: number): boolean =>
          (index + 1 === angles.length
            ? angles[0] + 2 * Math.PI
            : angles[index + 1]) -
            angle <
          Math.PI,
      );
      const complete: number[] = seed.flatMap(
        (index: number | undefined): number[] =>
          index === undefined ? [] : [index],
      );
      previous =
        bounded && complete.length === seed.length ? complete : undefined;
      return result;
    };
  }

  /**
   * Intersect oriented unit half-planes in an admitted XZ chart. Enumerate
   * boundary pairs and retain intersections satisfying every inequality. Tight
   * constraints, rather than coordinate proximity, identify a common vertex. A
   * relative residual filter delegates uncertain signs to the exact-sign
   * determinant owner. Zero incidence means exact equality for the supplied
   * doubles, independently of observation uncertainty. A weak feasible pair
   * refuses. Callers supply finite dense arrays, unit normals and a bounded
   * section.
   */
  export function evaluateSupportSection(
    input: IAutoMovieEvaluateSupportSection.IInput,
  ): IAutoMovieEvaluateSupportSection.IResult {
    return createSupportSectionQuery(input)(input.offsets);
  }

  /**
   * Evaluate a completed quad generating level at its existing topology.
   *
   * Each face in the input must have four corners. A level-zero quad cage
   * qualifies directly. Refine a polygonal cage once before passing its level
   * here. The result shares the level's face, position and UV buffers and
   * supplies limit positions, normals and source-face parameters.
   *
   * @param level Completed quad topology and its generating coordinates.
   * @returns Quad surface in the level's cage-local metre frame.
   * @throws Error for a nonquad input level or unresolved limit evaluation.
   */
  export function evaluateSubdivisionLevel(
    level: IAutoMovieSubdivisionLevel,
  ): IAutoMovieSubdivisionSurface {
    const offsets: readonly number[] = level.topology.faceOffsets;
    for (let f: number = 0; f + 1 < offsets.length; ++f)
      if (offsets[f + 1]! - offsets[f]! !== 4)
        throw new Error(
          "Subdivision evaluation requires a quad generating level",
        );
    const limit: IAutoMovieLimitSubdivisionLevel.IResult =
      limitSubdivisionLevel(level);
    const parameters: IAutoMovieSubdivisionParameter[] =
      new Array<IAutoMovieSubdivisionParameter>(level.topology.vertexCount);
    level.topology.faceVertices.forEach((v: number, c: number): void => {
      if (parameters[v] !== undefined) return;
      parameters[v] = {
        face: level.parameterFaces[c]!,
        corner:
          level.parameterCorners[c] === -1 ? null : level.parameterCorners[c]!,
        u: level.parameterU[c]!,
        v: level.parameterV[c]!,
      };
    });
    return {
      positions: level.positions,
      limitPositions: limit.positions,
      faces: level.topology.faceVertices,
      normals: limit.normals,
      normalFaces: limit.cornerNormals,
      uvs: level.uvs,
      uvFaces: level.cornerUvs,
      parameters,
    };
  }

  /**
   * Fit a manifold quad crop to authored limit points after two refinements.
   *
   * Supply finite cage-local controlling positions and optional finite limit
   * targets in metres, dense anchor flags and safe integer source-face
   * ordinals. Anchor rows constrain the source controls. A limit target
   * constrains the corresponding refined limit point. Coarse controls and fine
   * detail compose on the same refinement identities.
   *
   * The support collar and the refined surface outside the region stay fixed.
   * Active limit targets along unsupported interior creases are refused. Output
   * contains the generating level, solved coarse controls and largest local
   * equality residual. The caller checks the resulting shape and poses.
   *
   * @throws Error for invalid geometry or constraints, incomplete solves or
   *   unrepresentable fitted values.
   */
  export function fitSubdivisionDomain(
    props: IAutoMovieFitSubdivisionDomain.IProps,
  ): IAutoMovieFitSubdivisionDomain.IResult {
    let level: IAutoMovieSubdivisionLevel = admitSubdivisionCage(props.cage);
    const old: number = level.topology.vertexCount;
    if (props.controlPositions.length !== 3 * old)
      throw new Error("fitting control positions must be source vertex triples");
    if (props.anchors.length !== old || props.limitTargets.length !== old)
      throw new Error("fitting constraints must match the source vertex count");
    for (let e: number = 0; e < level.topology.edgeSharpness.length; e++) {
      if (
        level.topology.edgeSharpness[e] === 0 ||
        level.topology.edgeCorners[2 * e + 1] === -1
      )
        continue;
      for (let end: number = 0; end < 2; end++) {
        const vertex: number = level.topology.edgeVertices[2 * e + end]!;
        if (props.limitTargets[vertex] !== null)
          throw new Error(
            `fitting limit target ${vertex} is incident to an unsupported interior crease`,
          );
      }
    }
    for (const face of props.regionFaces)
      if (face < 0 || face >= props.cage.faces.length)
        throw new Error("fitting region face is out of range");
    const coarseStencil: IAutoMovieSubdivisionStencil = AutoMovieEngineSweep.stencilSubdivisionLimit(
      props.cage.faces,
      old,
    );
    let refinement: Array<Map<number, number>> = Array.from(
      { length: old },
      (_: unknown, i: number): Map<number, number> => new Map([[i, 1]]),
    );
    for (let step: number = 0; step < 2; step++) {
      refinement = refineSubdivisionStencils(level.topology, refinement);
      level = refineSubdivisionLevel(level);
    }
    const count: number = level.topology.vertexCount;
    const fineFaces: number[][] = Array.from(
      { length: level.topology.faceOffsets.length - 1 },
      (_: unknown, f: number): number[] =>
        level.topology.faceVertices.slice(
          level.topology.faceOffsets[f],
          level.topology.faceOffsets[f + 1],
        ),
    );
    const fineStencil: IAutoMovieSubdivisionStencil = AutoMovieEngineSweep.stencilSubdivisionLimit(
      fineFaces,
      count,
    );
    const equalities: Array<IFitSubdivisionDomainEquality> = [];
    function stencil(
      input: IAutoMovieSubdivisionStencil,
      i: number,
    ): Map<number, number> {
      const terms: Map<number, number> = new Map();
      for (let k: number = input.offsets[i]!; k < input.offsets[i + 1]!; k++) {
        const j: number = input.indices[k]!;
        terms.set(j, (terms.get(j) ?? 0) + input.weights[k]!);
      }
      return terms;
    }
    for (let i: number = 0; i < old; i++) {
      const target: readonly [number, number, number] | null =
        props.limitTargets[i]!;
      if (target !== null) {
        const terms: Map<number, number> = stencil(coarseStencil, i);
        for (const [j, weight] of stencil(fineStencil, i))
          if (j >= old) terms.set(j, (terms.get(j) ?? 0) + weight);
        equalities.push({ terms, target });
      }
      if (props.anchors[i])
        equalities.push({
          terms: new Map([[i, 1]]),
          target: props.controlPositions.slice(3 * i, 3 * i + 3),
        });
    }
    const outside: Set<number> = new Set();
    fineFaces.forEach((face: number[], f: number): void => {
      if (!props.regionFaces.has(Math.floor(f / 16)))
        for (const vertex of face) outside.add(vertex);
    });
    refinement.forEach((row: Map<number, number>, i: number): void => {
      const pureAnchor: boolean = [...row.keys()].every(
        (j: number): boolean => props.anchors[j]!,
      );
      if (i >= old && pureAnchor)
        equalities.push({ terms: new Map([[i, 1]]), target: [0, 0, 0] });
      else if (outside.has(i) && (i >= old || !pureAnchor)) {
        const terms: Map<number, number> = new Map(row);
        if (i >= old) terms.set(i, 1);
        const controls: [number, number][] = [...row];
        equalities.push({
          terms,
          target: [0, 1, 2].map((axis: number): number =>
            controls.reduce(
              (sum: number, [j, weight]: [number, number]): number =>
                sum + weight * props.controlPositions[3 * j + axis]!,
              0,
            ),
          ),
        });
      }
    });
    const energy: Array<Map<number, number>> = subdivisionBendingRows(level).map(
      (row: Map<number, number>): Map<number, number> => {
        const terms: Map<number, number> = new Map();
        for (const [i, weight] of row) {
          for (const [j, coefficient] of refinement[i]!)
            terms.set(j, (terms.get(j) ?? 0) + weight * coefficient);
          if (i >= old) terms.set(i, (terms.get(i) ?? 0) + weight);
        }
        return terms;
      },
    );
    const rows: IAutoMovieQuadraticRow[] = [
      ...equalities.map(
        (row: {
          terms: Map<number, number>;
          target: readonly number[];
        }): IAutoMovieQuadraticRow => ({
          indices: [...row.terms.keys()],
          weights: [...row.terms.values()],
          lower: 0,
          upper: 0,
        }),
      ),
      ...energy.map(
        (row: Map<number, number>, i: number): IAutoMovieQuadraticRow => ({
          indices: [...row.keys(), count + i],
          weights: [...row.values()].map((x: number): number => -x).concat(1),
          lower: 0,
          upper: 0,
        }),
      ),
    ];
    const diagonal: number[] = [
      ...new Array<number>(count).fill(0),
      ...new Array<number>(count).fill(1),
    ];
    const linear: number[] = new Array<number>(2 * count).fill(0);
    const solve: ReturnType<
      typeof AutoMovieEngineMath.prepareEqualityQuadraticProgram
    > = AutoMovieEngineMath.prepareEqualityQuadraticProgram({
      diagonal,
      linear,
      rows,
    });
    const bounds: number[] = new Array<number>(rows.length).fill(0);
    const coordinates: number[] = new Array<number>(3 * count).fill(0);
    const iterations: number[] = [];
    let maximumEqualityError: number = 0;
    for (let axis: number = 0; axis < 3; axis++) {
      for (let i: number = 0; i < equalities.length; i++)
        bounds[i] = equalities[i]!.target[axis]!;
      const solved: IAutoMovieSolveQuadraticProgram.IResult =
        solve(bounds);
      if (solved.status !== 1)
        throw new Error(`subdivision fitting solve incomplete: ${solved.status}`);
      // This and the following infinity tests detect overflow of this code's own
      // solve and limit evaluation, not an invalid input.
      if (solved.maximumViolation === Infinity)
        throw new Error("Subdivision fitting residual must be finite");
      maximumEqualityError = Math.max(
        maximumEqualityError,
        solved.maximumViolation,
      );
      iterations.push(solved.iterations);
      for (let i: number = 0; i < count; i++) {
        const value: number = solved.primal[i]!;
        if (AutoMovieEngineMath.overflowsBinary64(value))
          throw new Error("Subdivision fitted controls must be finite");
        coordinates[3 * i + axis] = value;
      }
    }
    const positions: number[] = new Array<number>(3 * count).fill(0);
    refinement.forEach((row: Map<number, number>, i: number): void => {
      for (let axis: number = 0; axis < 3; axis++) {
        let value: number = i >= old ? coordinates[3 * i + axis]! : 0;
        for (const [j, weight] of row) {
          value += weight * coordinates[3 * j + axis]!;
          // Tested at each step, before an opposite infinity can meet it.
          if (AutoMovieEngineMath.overflowsBinary64(value))
            throw new Error("Subdivision fitted positions must be finite");
        }
        positions[3 * i + axis] = value;
      }
    });
    if (level.uvs?.some(AutoMovieEngineMath.overflowsBinary64))
      throw new Error("Subdivision fitted UVs must be finite");
    return {
      level: { ...level, positions },
      coarseControls: coordinates.slice(0, 3 * old),
      maximumEqualityError,
      iterations,
    };
  }

  /**
   * Fit disjoint source-face regions and compose their deltas on the joined
   * cage.
   *
   * The requested refinement level is a whole number from 2 through 6 and
   * defaults to 2. Each nonempty region names a disjoint set of source faces,
   * with finite samples and limit targets in cage-local metres. All constraint
   * vertices must belong to the region. An empty list uniformly refines the
   * original cage and returns zero fitting residual.
   *
   * Four edge-adjacent rings support each local solve. The support collar and
   * shared boundaries stay anchored. Globally refined topology, source-face
   * parameters and indexed UVs retain their identities. The result includes the
   * largest local equality residual. The caller checks the resulting shape,
   * intersections and poses.
   *
   * @throws Error for invalid depths, geometry or regions, incomplete fits or
   *   unrepresentable fitted coordinates and residuals.
   */
  export function fitSubdivisionRegions(
    props: IAutoMovieFitSubdivisionRegions.IProps,
  ): IAutoMovieFitSubdivisionRegions.IResult {
    const requested: number = props.levels === undefined ? 2 : props.levels;
    if (requested < 2 || requested > 6)
      throw new Error("fitted subdivision levels must be an integer from 2 to 6");
    const source: IAutoMovieSubdivisionLevel = admitSubdivisionCage(props.cage);
    const levels: IAutoMovieSubdivisionLevel[] = [source];
    for (let step: number = 0; step < 2; step++)
      levels.push(refineSubdivisionLevel(levels[step]!));
    let output: IAutoMovieSubdivisionLevel = {
      ...levels[2]!,
      positions: [...levels[2]!.positions],
    };
    const faceCount: number = props.cage.faces.length;
    const adjacency: Array<Set<number>> = Array.from(
      { length: faceCount },
      (): Set<number> => new Set(),
    );
    for (let e: number = 0; e < source.topology.edgeSharpness.length; e++) {
      const left: number = source.topology.edgeCorners[2 * e]!;
      const right: number = source.topology.edgeCorners[2 * e + 1]!;
      if (right === -1) continue;
      const a: number = source.topology.cornerFaces[left]!;
      const b: number = source.topology.cornerFaces[right]!;
      adjacency[a]!.add(b);
      adjacency[b]!.add(a);
    }
    const owned: Set<number> = new Set();
    let maximumEqualityError: number = 0;
    for (const region of props.regions) {
      const inside: Set<number> = new Set();
      for (const f of region.faces) {
        if (f < 0 || f >= faceCount || owned.has(f))
          throw new Error(
            "fitting regions must name disjoint valid source faces",
          );
        owned.add(f);
        for (const vertex of props.cage.faces[f]!) inside.add(vertex);
      }
      if (!region.faces.size)
        throw new Error("fitting region must contain a face");
      for (const vertex of [
        ...region.samples.keys(),
        ...region.limitTargets.keys(),
        ...region.anchors,
      ])
        if (!inside.has(vertex))
          throw new Error(
            "fitting region constraint is outside its source vertices",
          );
      for (const targets of [region.samples, region.limitTargets])
        for (const target of targets.values())
          // Validate grouping before samples become flat cage positions.
          if (target.length !== 3)
            throw new Error("Fitting constraints must contain metre triples");
      const selected: Set<number> = new Set(region.faces);
      let front: number[] = [...region.faces];
      for (let ring: number = 0; ring < 4; ring++) {
        const next: number[] = [];
        for (const f of front)
          for (const other of adjacency[f]!) {
            if (selected.has(other)) continue;
            selected.add(other);
            next.push(other);
          }
        front = next;
      }
      const globalFaces: number[] = [...selected].sort(
        (a: number, b: number): number => a - b,
      );
      const globalVertices: number[] = [];
      const localVertex: Map<number, number> = new Map();
      function index(v: number): number {
        let found: number | undefined = localVertex.get(v);
        if (found === undefined) {
          found = globalVertices.length;
          globalVertices.push(v);
          localVertex.set(v, found);
        }
        return found;
      }
      const faces: number[][] = globalFaces.map((f: number): number[] =>
        props.cage.faces[f]!.map(index),
      );
      const cropEdges: Set<string> = new Set();
      for (const face of faces)
        face.forEach((a: number, k: number): void => {
          const b: number = face[(k + 1) % 4]!;
          cropEdges.add(`${Math.min(a, b)},${Math.max(a, b)}`);
        });
      const creases: NonNullable<IAutoMovieSubdivisionCage["creases"]>[number][] =
        [];
      for (const crease of props.cage.creases ?? []) {
        const a: number | undefined = localVertex.get(crease.from);
        const b: number | undefined = localVertex.get(crease.to);
        if (
          a !== undefined &&
          b !== undefined &&
          cropEdges.has(`${Math.min(a, b)},${Math.max(a, b)}`)
        )
          creases.push({ from: a, to: b, sharpness: crease.sharpness });
      }
      const controls: number[] = globalVertices.flatMap((v: number): number[] =>
        props.cage.positions.slice(3 * v, 3 * v + 3),
      );
      const samples: number[] = globalVertices.flatMap((v: number): number[] => [
        ...(region.samples.get(v) ??
          props.cage.positions.slice(3 * v, 3 * v + 3)),
      ]);
      const anchors: boolean[] = globalVertices.map(
        (v: number): boolean => !inside.has(v) || region.anchors.has(v),
      );
      globalFaces.forEach((f: number, local: number): void => {
        if (!region.faces.has(f))
          for (const v of faces[local]!) anchors[v] = true;
      });
      const regionFaces: Set<number> = new Set(
        globalFaces.flatMap((f: number, i: number): number[] =>
          region.faces.has(f) ? [i] : [],
        ),
      );
      const fitted: IAutoMovieFitSubdivisionDomain.IResult = fitSubdivisionDomain(
        {
          cage: { positions: samples, faces, creases },
          controlPositions: controls,
          anchors,
          limitTargets: globalVertices.map(
            (v: number): readonly [number, number, number] | null =>
              region.limitTargets.get(v) ?? null,
          ),
          regionFaces,
        },
      );
      maximumEqualityError = Math.max(
        maximumEqualityError,
        fitted.maximumEqualityError,
      );
      let crop: IAutoMovieSubdivisionLevel = admitSubdivisionCage({
        positions: controls,
        faces,
        creases,
      });
      let vertexMap: number[] = globalVertices;
      let faceMap: number[] = globalFaces;
      for (let step: number = 0; step < 2; step++) {
        const whole: IAutoMovieSubdivisionLevel = levels[step]!;
        const nextVertices: number[] = [...vertexMap];
        const nextFaces: number[] = [];
        faceMap.forEach((f: number, local: number): void => {
          for (let k: number = 0; k < 4; k++) {
            const lc: number = crop.topology.faceOffsets[local]! + k;
            const gc: number = whole.topology.faceOffsets[f]! + k;
            nextVertices[
              crop.topology.vertexCount + crop.topology.cornerEdges[lc]!
            ] = whole.topology.vertexCount + whole.topology.cornerEdges[gc]!;
            nextFaces[4 * local + k] = gc;
          }
          nextVertices[
            crop.topology.vertexCount + crop.topology.edgeSharpness.length + local
          ] =
            whole.topology.vertexCount + whole.topology.edgeSharpness.length + f;
        });
        crop = refineSubdivisionLevel(crop);
        vertexMap = nextVertices;
        faceMap = nextFaces;
      }
      vertexMap.forEach((global: number, local: number): void => {
        for (let axis: number = 0; axis < 3; axis++) {
          const delta: number =
            fitted.level.positions[3 * local + axis]! -
            crop.positions[3 * local + axis]!;
          output.positions[3 * global + axis]! += delta;
          // Detects overflow of this code's own delta composition, not an
          // invalid input, before an opposite infinity can meet it.
          if (
            AutoMovieEngineMath.overflowsBinary64(delta) ||
            AutoMovieEngineMath.overflowsBinary64(
              output.positions[3 * global + axis]!,
            )
          )
            throw new Error("Fitted subdivision arithmetic must remain finite");
        }
      });
    }
    for (let step: number = 2; step < requested; step++)
      output = refineSubdivisionLevel(output);
    // Detects overflow of this code's own fit and refinement, not an invalid
    // input.
    if (
      maximumEqualityError === Infinity ||
      output.positions.some(AutoMovieEngineMath.overflowsBinary64) ||
      output.uvs?.some(AutoMovieEngineMath.overflowsBinary64)
    )
      throw new Error("Fitted subdivision arithmetic must remain finite");
    return { level: output, maximumEqualityError };
  }

  /**
   * Integrate the strongest compact radial site field over a convex polygon.
   *
   * The caller supplies a dense finite polygon and at most 512 finite sphere
   * centres in one common length unit and an orthonormal plane frame. Site Z is
   * signed distance from the plane. The common radius is positive with
   * representable nonzero square. The field is the strongest positive (1 -
   * distance² / radius²) raised to power 2 or 3.
   *
   * Returns the unsigned footprint area, integrated scalar in squared units and
   * integrated planar gradient in length units. A degenerate footprint or an
   * empty field returns zero scalar and gradient. The caller owns convexity and
   * site selection. Estimates use binary64 arithmetic.
   *
   * @throws Error for invalid input or unrepresentable geometry arithmetic.
   */
  export function integrateRadialField(
    props: IAutoMovieIntegrateRadialField.IProps,
  ): IAutoMovieIntegrateRadialField.IOutput {
    if (props.radius <= 0 || props.sites.length > 512)
      throw new Error(
        "Radial footprint needs a positive radius and at most 512 sites",
      );
    const radiusSquared: number = props.radius * props.radius;
    // Detects underflow or overflow of this code's own squared radius, not an
    // invalid input.
    if (radiusSquared === 0 || radiusSquared === Infinity)
      throw new Error(
        "Radial support radius exceeds the squared-coordinate range",
      );
    const polygon: Point[] = props.polygon.map(
      (point: readonly [number, number]): Point => [point[0], point[1]],
    );
    const sites: IAutoMovieIntegrateRadialField.ISite[] = [];
    for (const site of props.sites) {
      // A sphere that does not reach the plane contributes no positive field
      // and cannot take a point from the support of a sphere that does.
      if (Math.abs(site.z) < props.radius) sites.push(site);
    }
    const signed: number = AutoMovieEnginePlanarArea.measureTuples(polygon);
    // Detects overflow of this code's own area sum, not an invalid input.
    if (signed === Infinity)
      throw new Error("Radial footprint area exceeds finite arithmetic");
    if (signed < 0) polygon.reverse();
    const extent: number = Math.abs(signed);
    if (extent === 0 || sites.length === 0)
      return { integral: 0, gradient: [0, 0], area: extent };
    const squares = sites.map(({ x, y, z }) => {
      const sx: number = x * x;
      const sy: number = y * y;
      const sz: number = z * z;
      return {
        x: sx,
        y: sy,
        z: sz,
        overflows: [sx, sy, sz].some(AutoMovieEngineMath.overflowsBinary64),
      };
    });
    let integral: number = 0;
    const gradient: Point = [0, 0];
    for (let i: number = 0; i < sites.length; ++i) {
      const site: IAutoMovieIntegrateRadialField.ISite = sites[i]!;
      const own = squares[i]!;
      let cell: Point[] = polygon;
      for (let j: number = 0; j < sites.length && cell.length >= 3; ++j) {
        if (i === j) continue;
        const other: IAutoMovieIntegrateRadialField.ISite = sites[j]!;
        const normal: Point = [2 * (other.x - site.x), 2 * (other.y - site.y)];
        const opposite = squares[j]!;
        const constant: number =
          opposite.x + opposite.y + opposite.z - own.x - own.y - own.z;
        // Detects overflow of this code's own bisector, not an invalid input,
        // with each square tested before the differences can meet it.
        if (
          AutoMovieEngineMath.overflowsBinary64(normal[0]) ||
          AutoMovieEngineMath.overflowsBinary64(normal[1]) ||
          opposite.overflows ||
          own.overflows ||
          AutoMovieEngineMath.overflowsBinary64(constant)
        )
          throw new Error("Radial site partition exceeds finite arithmetic");
        if (normal[0] === 0 && normal[1] === 0 && constant === 0) {
          if (j < i) cell = [];
          continue;
        }
        cell = clip(cell, normal, constant);
      }
      const result: IRadialIntegral = integrate(
        cell,
        site,
        radiusSquared,
        props.power,
      );
      integral += result.integral;
      gradient[0] += result.gradient[0];
      gradient[1] += result.gradient[1];
    }
    // Detects overflow of this code's own integration, not an invalid input.
    if (
      AutoMovieEngineMath.overflowsBinary64(integral) ||
      gradient.some(AutoMovieEngineMath.overflowsBinary64)
    )
      throw new Error(
        "Radial footprint integration exceeded finite arithmetic",
      );
    return {
      integral: Math.max(0, Math.min(extent, integral)),
      gradient,
      area: extent,
    };
  }

  /**
   * Intersect two convex planar polygons in one common coordinate unit.
   *
   * Sutherland-Hodgman clipping retains the subject's winding and includes the
   * clipping edges. The subject and boundary may wind either way. Inputs must
   * be finite, convex and numerically well scaled. A zero-area boundary returns
   * empty; point/line contact may return a nonempty zero-area outline. Binary64
   * arithmetic has no directed rounding or independent convexity validation.
   */
  export function intersectConvexPolygons(
    subject: readonly (readonly [number, number])[],
    boundary: readonly (readonly [number, number])[],
  ): [number, number][] {
    const signed: number = AutoMovieEnginePlanarArea.measureTuples(boundary);
    if (signed === 0) return [];
    const sense: number = Math.sign(signed);
    let polygon: [number, number][] = subject.map(
      (p: readonly [number, number]): [number, number] => [...p],
    );
    for (let i: number = 0; i < boundary.length && polygon.length !== 0; ++i) {
      const a: readonly [number, number] = boundary[i]!;
      const b: readonly [number, number] = boundary[(i + 1) % boundary.length]!;
      const dx: number = b[0] - a[0];
      const dy: number = b[1] - a[1];
      polygon = clipPlanarPolygonEdge(
        polygon,
        (p: [number, number]): number =>
          sense * (dx * (p[1] - a[1]) - dy * (p[0] - a[0])),
        0,
        // A crossing whose end lies on the edge would duplicate that kept vertex.
        (
          previous: [number, number],
          current: [number, number],
          dp: number,
          dc: number,
        ): [number, number] | undefined => {
          if (dp === 0 || dc === 0) return undefined;
          const t: number = dp / (dp - dc);
          return [
            previous[0] + t * (current[0] - previous[0]),
            previous[1] + t * (current[1] - previous[1]),
          ];
        },
      );
    }
    return polygon;
  }

  /**
   * Draw one clearance segment per witness in the supplied order.
   *
   * Each witness names three safe integer front vertices and three finite
   * weights. Its front position is their weighted sum in mesh-local metres. The
   * back position subtracts the finite signed gap on the selected X, Y or Z
   * axis. A negative gap flags the mark. The caller's anchor names the shared
   * frame, with null for world space.
   *
   * @param props The front mesh, measured axis, ordered witnesses and mark
   *   path.
   * @returns Clearance marks with owned segment points and the supplied anchor.
   * @throws Error for malformed witness data, addressing or unrepresentable
   *   endpoints.
   */
  export function markMeshClearance(
    props: IAutoMovieMarkMeshClearance.IProps,
  ): IAutoMovieMark[] {
    if (props.front.positions.length % 3 !== 0)
      throw new Error(
        "markAutoMovieMeshClearance: front positions must hold XYZ triples",
      );
    const vertices: number = props.front.positions.length / 3;
    const axis: number = { x: 0, y: 1, z: 2 }[props.axis];
    return Array.from(
      props.witnesses,
      (
        witness: IAutoMovieMeshClearanceWitness,
        ordinal: number,
      ): IAutoMovieMark => {
        if (witness.vertices.length !== 3 || witness.weights.length !== 3)
          throw new Error(
            `markAutoMovieMeshClearance: witness ${ordinal} does not hold three vertices and three weights`,
          );
        const front: number[] = [0, 0, 0];
        for (let k: number = 0; k < 3; ++k) {
          const vertex: number = witness.vertices[k]!;
          const weight: number = witness.weights[k]!;
          if (vertex < 0 || vertex >= vertices)
            throw new Error(
              `markAutoMovieMeshClearance: witness ${ordinal} names vertex ${vertex}, outside the ${vertices} vertices of the front mesh`,
            );
          for (let c: number = 0; c < 3; c++) {
            front[c]! += weight * props.front.positions[vertex * 3 + c]!;
          }
        }
        const back: number[] = [...front];
        back[axis]! -= witness.gap;
        const points: number[] = [...front, ...back];
        // Detects overflow of this code's own endpoint arithmetic, not an
        // invalid input.
        if (points.some(AutoMovieEngineMath.overflowsBinary64))
          throw new Error(
            `markAutoMovieMeshClearance: witness ${ordinal} has overflowed endpoints`,
          );
        return {
          path: `${props.path}/clearance/${ordinal}`,
          kind: "clearance",
          label: "clearance witness",
          color: 0x9acd32,
          shape: { type: "segments", points },
          flagged: witness.gap < 0,
          anchor: props.anchor,
        };
      },
    );
  }

  /**
   * Measure convex and concave feature edges and their nearby triangle rows.
   *
   * Supply complete finite XYZ triangles and a positive finite reach in metres.
   * Vertex addresses are safe integers in the input. Coincident positions share
   * welded edge identity. Edges with two nondegenerate incident triangles and a
   * dihedral above 30 degrees qualify. The second face's centroid behind the
   * first face marks a convex feature. Each triangle stores up to sixteen edges
   * by segment-to-triangle distance, with ties resolved by feature ordinal.
   */
  export function measureFeatureEdges(
    props: IAutoMovieMeasureFeatureEdges.IProps,
  ): IAutoMovieMeasureFeatureEdges.IResult {
    const { positions, indices, reach }: IAutoMovieMeasureFeatureEdges.IProps =
      props;
    if (reach <= 0) throw new Error("feature edge reach must be above zero");
    if (positions.length % 3 !== 0 || indices.length % 3 !== 0)
      throw new Error(
        "Feature edge positions and indices must be complete triples.",
      );
    const vertexCount: number = positions.length / 3;
    const triangleCount: number = indices.length / 3;

    // 1. Weld exactly equal positions.
    const welded: number[] = new Array<number>(vertexCount);
    const ids: Map<string, number> = new Map();
    for (let v: number = 0; v < vertexCount; ++v) {
      const x: number = positions[3 * v]!,
        y: number = positions[3 * v + 1]!,
        z: number = positions[3 * v + 2]!;
      const key: string = `${x},${y},${z}`;
      let id: number | undefined = ids.get(key);
      if (id === undefined) {
        id = v;
        ids.set(key, id);
      }
      welded[v] = id;
    }
    function point(v: number): IAutoMovieVector3 {
      return {
        x: positions[3 * v]!,
        y: positions[3 * v + 1]!,
        z: positions[3 * v + 2]!,
      };
    }
    const corners: IAutoMovieVector3[][] = [];
    const normals: (IAutoMovieVector3 | null)[] = [];
    for (let t: number = 0; t < triangleCount; ++t) {
      const vs: number[] = [
        indices[3 * t]!,
        indices[3 * t + 1]!,
        indices[3 * t + 2]!,
      ];
      if (vs.some((v: number): boolean => v < 0 || v >= vertexCount))
        throw new Error(`feature edge triangle ${t} has an index out of range`);
      const [a, b, c]: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] =
        vs.map(point) as [
          IAutoMovieVector3,
          IAutoMovieVector3,
          IAutoMovieVector3,
        ];
      corners.push([a, b, c]);
      const n: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(b, a),
        AutoMovieEngineVector3.subtract(c, a),
      );
      const length: number = Math.hypot(n.x, n.y, n.z);
      normals.push(
        length > 0 ? AutoMovieEngineVector3.scale(n, 1 / length) : null,
      );
    }

    // 2. Edges by welded endpoint pair, with the triangles sharing them.
    const sides: Map<string, IMeasureFeatureEdgesSidesEntry> = new Map();
    for (let t: number = 0; t < triangleCount; ++t) {
      if (normals[t] === null) continue;
      for (let k: number = 0; k < 3; ++k) {
        const u: number = indices[3 * t + k]!;
        const v: number = indices[3 * t + ((k + 1) % 3)]!;
        const wu: number = welded[u]!;
        const wv: number = welded[v]!;
        if (wu === wv) continue;
        const key: string = wu < wv ? `${wu}:${wv}` : `${wv}:${wu}`;
        const side: IMeasureFeatureEdgesSide | undefined = sides.get(key);
        if (side === undefined) sides.set(key, { a: u, b: v, triangles: [t] });
        else side.triangles.push(t);
      }
    }
    const edges: IAutoMovieMeasureFeatureEdges.IEdge[] = [];
    for (const side of sides.values()) {
      if (side.triangles.length !== 2) continue;
      const [first, second]: [number, number] = side.triangles as [
        number,
        number,
      ];
      const n1: IAutoMovieVector3 = normals[first]!;
      const n2: IAutoMovieVector3 = normals[second]!;
      if (AutoMovieEngineVector3.dot(n1, n2) >= FEATURE_COSINE) continue;
      const [p, q, r]: IAutoMovieVector3[] = corners[second]!;
      const centroid: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(AutoMovieEngineVector3.add(p!, q!), r!),
        1 / 3,
      );
      edges.push({
        a: point(side.a),
        b: point(side.b),
        convex:
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(centroid, corners[first]![0]!),
            n1,
          ) < 0,
      });
    }

    // 3. Each triangle's edges within reach.
    const segments = edges.map(({ a, b }) => ({
      segment: solveClosestSegmentParameters.prepareClosestSegment(a, b),
      end: b,
    }));
    const triangles: number[][] = corners.map(
      (triangle: IAutoMovieVector3[]): number[] => {
        const distanceToTriangle: ReturnType<
          typeof prepareSegmentTriangleDistance
        > = prepareSegmentTriangleDistance(triangle);
        return segments
          .map(
            (
              { segment, end },
              index: number,
            ): [number, number] => [distanceToTriangle(segment, end), index],
          )
          .filter(([distance]: [number, number]): boolean => distance <= reach)
          .sort(
            (x: [number, number], y: [number, number]): number =>
              x[0] - y[0] || x[1] - y[1],
          )
          .slice(0, LIST_LIMIT)
          .map(([, index]: [number, number]): number => index);
      },
    );
    return { edges, triangles, reach };
  }

  /**
   * Measure minimum front-minus-back depth over projected triangle overlap.
   *
   * Read both meshes in one metre frame. Project onto the two axes orthogonal
   * to the selected depth axis, and skip triangles of zero projected area. The
   * result in original front-triangle order contains only triangles with
   * overlap. Positive gaps are clear, zero is contact and negative reverses the
   * requested order. The optional visitor receives every overlap vertex and its
   * front barycentric weights. Invalid mesh buffers, a bad axis or overflowing
   * clearance arithmetic raise errors.
   */
  export function measureMeshClearance(
    front: IAutoMovieMesh,
    back: IAutoMovieMesh,
    axis: "x" | "y" | "z",
    visit?: (witness: IAutoMovieMeshClearanceWitness) => void,
  ): IAutoMovieMeasureMeshClearance.IResult {
    const axes: readonly number[] = depthAxes(axis);
    const fronts: MeasureMeshClearanceIProjectedTriangle[] = triangles(
      front,
      axes,
    );
    const backs: MeasureMeshClearanceIProjectedTriangle[] = triangles(
      back,
      axes,
    );
    const clip: (ReturnType<typeof prepareMeshClearanceClip> | undefined)[] =
      backs.map((t: MeasureMeshClearanceIProjectedTriangle) =>
        t.area === 0 ? undefined : prepareMeshClearanceClip(t),
      );
    // A hierarchy rejects disjoint projected regions before polygon clipping.
    // Touching bounds survive: an edge or point can own the minimum depth.
    const tree: ITriangleTree | null = triangleTree(
      backs.filter(
        (t: MeasureMeshClearanceIProjectedTriangle): boolean => t.area !== 0,
      ),
    );
    const result: IMeasureMeshClearanceResultItem[] = [];
    fronts.forEach(
      (a: MeasureMeshClearanceIProjectedTriangle, triangle: number): void => {
        if (a.area === 0) return;
        let minimum: number = Infinity;
        for (const b of overlappingTriangles(tree, a.bounds))
          for (const point of clip[b.ordinal]!(a.points)) {
            const weights: number[] = barycentric(a, point);
            const upper: number = depth(a, weights);
            const lower: number = depth(b, barycentric(b, point));
            const gap: number = upper - lower;
            // Interpolated depths of finite corners and their gap can overflow.
            if (
              AutoMovieEngineMath.overflowsBinary64(upper) ||
              AutoMovieEngineMath.overflowsBinary64(lower) ||
              AutoMovieEngineMath.overflowsBinary64(gap)
            )
              throw new Error("Mesh clearance arithmetic must remain finite.");
            minimum = Math.min(minimum, gap);
            visit?.({
              triangle,
              backTriangle: b.ordinal,
              vertices: [...a.vertices],
              weights,
              gap,
            });
          }
        if (minimum !== Infinity) result.push({ triangle, minimum });
      },
    );
    return result;
  }

  /**
   * Enclose each point's projection onto a stored direction in an outward
   * rounded interval, relative to an origin.
   *
   * Points, origin and direction share one metre frame. The direction is scaled
   * so its largest absolute component is one, and is taken as stored: rounding
   * in how a caller proposed it never matters, because the intervals enclose
   * the projections of the supplied points onto exactly this direction. The
   * result also carries an upper enclosure of that scaled direction's norm, so
   * a caller can turn an interval gap into a Euclidean lower bound. A zero
   * direction yields `[0, 0]` for every point and a zero norm, which proves no
   * separation. The origin defaults to the first point.
   *
   * Throws on an empty point run, a missing coordinate in a point, the origin
   * or the direction, and, through `adjacentFloat64`, on a difference or
   * enclosure step that overflows. Projection separation and attachment contact
   * are the two consumers.
   *
   * @param points Points to project, read only.
   * @param raw Stored direction, read only.
   * @param origin Reference point the projections are measured from.
   * @returns One owned interval per point and the norm enclosure.
   */
  export function measureProjectionIntervals(
    points: readonly IAutoMovieVector3[],
    raw: IAutoMovieVector3,
    origin: IAutoMovieVector3 = points[0]!,
  ): IAutoMovieProjectionIntervals {
    if (points.length === 0)
      throw new Error("Projection intervals require nonempty points.");
    const scale: number = Math.max(
      Math.abs(raw.x),
      Math.abs(raw.y),
      Math.abs(raw.z),
    );
    if (scale === 0)
      return {
        intervals: points.map((): [number, number] => [0, 0]),
        normUpper: 0,
      };
    const direction: IAutoMovieVector3 = {
      x: raw.x / scale,
      y: raw.y / scale,
      z: raw.z / scale,
    };
    let norm2: number = 0;
    for (const value of [direction.x, direction.y, direction.z])
      norm2 = AutoMovieEngineMath.adjacentFloat64(
        norm2 + AutoMovieEngineMath.adjacentFloat64(value * value, true),
        true,
      );
    let normUpper: number = Math.sqrt(norm2);
    while (
      AutoMovieEngineMath.adjacentFloat64(normUpper * normUpper, false) < norm2
    )
      normUpper = AutoMovieEngineMath.adjacentFloat64(normUpper, true);
    const intervals: [number, number][] = points.map(
      (point: IAutoMovieVector3): [number, number] => {
        let low: number = 0;
        let high: number = 0;
        for (const axis of MEASURE_PROJECTION_INTERVALS_AXES) {
          const component: number = direction[axis];
          if (component === 0) continue;
          const difference: number = point[axis] - origin[axis];
          const below: number =
            AutoMovieEngineMath.adjacentFloat64(difference, false) * component;
          const above: number =
            AutoMovieEngineMath.adjacentFloat64(difference, true) * component;
          low = AutoMovieEngineMath.adjacentFloat64(
            low +
              AutoMovieEngineMath.adjacentFloat64(
                Math.min(below, above),
                false,
              ),
            false,
          );
          high = AutoMovieEngineMath.adjacentFloat64(
            high +
              AutoMovieEngineMath.adjacentFloat64(Math.max(below, above), true),
            true,
          );
        }
        return [low, high];
      },
    );
    return { intervals, normUpper };
  }

  /**
   * Find the smallest joint forward travel of the front mesh's vertices along
   * one positive axis that restores a requested clearance over a back mesh.
   *
   * `measureMeshClearance` supplies every affine overlap witness, already-clear
   * ones included; each becomes the linear constraint that the barycentric
   * blend of its front vertices' travel closes its deficit. The objective is
   * half the sum of lumped mass times squared travel, each vertex's mass a
   * third of every incident triangle's area, an approximation of the surface
   * integral that infers no elasticity or tissue force. Each vertex travels
   * between zero and its largest incident face deficit, so no point moves
   * farther than the conservative per-triangle correction. Only vertices of
   * triangles with a positive deficit get a variable; the result lists them in
   * ascending vertex order with their travel in metres, and is empty when
   * nothing needs to move. Both meshes share the caller's frame and are only
   * read; this is directional ordering, not closed-volume collision or
   * anatomy.
   *
   * Travel is normalized by the largest cap and masses by their mean, scalar
   * changes that keep the minimizer. The solver accepts a row residual of 1e-7
   * in normalized travel units within 40 rounds; that is solver precision, not
   * added clearance. A negative clearance throws, as do the measurement's
   * refusals and an incomplete or infeasible solve, rather than returning the
   * conservative or a relaxed result. Callers must re-check after propagating
   * the travel through a shared skin and after Float32 export.
   *
   * @param front Mesh whose vertices move.
   * @param back Mesh it must clear.
   * @param axis Depth axis; travel is along its positive direction.
   * @param clearance Required nonnegative depth gap in metres.
   * @returns Travel per moved front vertex.
   */
  export function minimizeMeshClearance(
    front: IAutoMovieMesh,
    back: IAutoMovieMesh,
    axis: "x" | "y" | "z",
    clearance: number = 0,
  ): IAutoMovieMinimizeMeshClearance.IResult {
    if (clearance < 0)
      throw new Error("Minimum mesh clearance must be nonnegative.");
    const witnesses: IAutoMovieMeshClearanceWitness[] = [];
    const measured: IMinimizeMeshClearanceMeasuredItem[] = measureMeshClearance(
      front,
      back,
      axis,
      (witness: IAutoMovieMeshClearanceWitness): void => {
        witnesses.push(witness);
      },
    );
    // The measurement admitted the index buffer; null means vertex triples.
    const indices: number[] =
      front.indices ??
      Array.from(
        { length: front.positions.length / 3 },
        (_: unknown, i: number): number => i,
      );
    const caps: Map<number, number> = new Map();
    for (const { triangle, minimum } of measured) {
      const deficit: number = clearance - minimum;
      if (deficit <= 0) continue;
      for (const vertex of indices.slice(3 * triangle, 3 * triangle + 3))
        caps.set(vertex, Math.max(caps.get(vertex) ?? 0, deficit));
    }
    if (caps.size === 0) return [];
    const vertices: number[] = [...caps.keys()].sort(
      (a: number, b: number): number => a - b,
    );
    const lookup: Map<number, number> = new Map(
      vertices.map((vertex: number, index: number): [number, number] => [
        vertex,
        index,
      ]),
    );
    const mass: number[] = vertices.map((): number => 0);
    const p: number[] = front.positions;
    for (let i: number = 0; i < indices.length; i += 3) {
      const a: number = 3 * indices[i]!;
      const b: number = 3 * indices[i + 1]!;
      const c: number = 3 * indices[i + 2]!;
      const u: number[] = [
        p[b]! - p[a]!,
        p[b + 1]! - p[a + 1]!,
        p[b + 2]! - p[a + 2]!,
      ];
      const v: number[] = [
        p[c]! - p[a]!,
        p[c + 1]! - p[a + 1]!,
        p[c + 2]! - p[a + 2]!,
      ];
      // One third of physical triangle area is each incident vertex's lumped mass.
      const area: number =
        Math.hypot(
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        ) / 6;
      for (const vertex of indices.slice(i, i + 3)) {
        const id: number | undefined = lookup.get(vertex);
        if (id !== undefined) mass[id] += area;
      }
    }
    const upper: number[] = vertices.map((id: number): number => caps.get(id)!);
    let unit: number = 0;
    let mean: number = 0;
    for (let i: number = 0; i < upper.length; i++) {
      unit = Math.max(unit, upper[i]!);
      mean += mass[i]! / mass.length;
    }
    const constraints: IMinimizeMeshClearanceConstraint[] = witnesses.map(
      (
        witness: IAutoMovieMeshClearanceWitness,
      ): { group: number; row: IAutoMovieQuadraticRow } => {
        const ids: number[] = [];
        const weights: number[] = [];
        for (let i: number = 0; i < witness.vertices.length; i++) {
          const id: number | undefined = lookup.get(witness.vertices[i]!);
          if (id !== undefined) {
            ids.push(id);
            weights.push(witness.weights[i]!);
          }
        }
        return {
          group: witness.triangle,
          row: {
            indices: ids,
            weights,
            lower: (clearance - witness.gap) / unit,
            upper: null,
          },
        };
      },
    );
    const solved: IMinimizeMeshClearanceSolved =
      AutoMovieEngineMath.solveBoundedDisplacement({
        mass: mass.map((value: number): number => value / mean),
        upper: upper.map((value: number): number => value / unit),
        constraints,
        tolerance: 1e-7,
        maximumRounds: 40,
      });
    return vertices.map(
      (vertex: number, i: number): { vertex: number; distance: number } => ({
        vertex,
        distance: solved.travel[i]! * unit,
      }),
    );
  }

  /**
   * Admit a surface request and construct its right-handed orthonormal basis in
   * the caller's coordinate frame. The origin is copied unchanged in metres; x
   * is the normalized projection of forward into the normal's plane, y is
   * normal cross x, and normal is the supplied direction normalized. Direction
   * magnitudes supply no scale. Every returned vector is fresh and mutable;
   * input records are read only and are not retained.
   *
   * The normal takes priority through normal-cross-forward, then
   * side-cross-normal. This is Gram-Schmidt without subtracting nearly equal
   * parallel vectors. Zero directions and exact zero represented cross products
   * refuse. Near-parallel directions remain sensitive to binary64 rounding,
   * including cross-product underflow; there is no angular tolerance or
   * replacement world axis. This constructs a rigid basis only, without
   * admitting a surface mesh or certifying contact/support. Preparation,
   * placement and callers aligning measured geometry share this public
   * computation owner rather than assembling another basis convention.
   *
   * @param frame Origin and two independent directions, only read.
   * @returns Fresh origin and unit x, y and normal axes with x cross y =
   *   normal.
   * @throws Error on zero or represented-parallel directions.
   */
  export function normalizeSurfaceFrame(
    frame: IAutoMovieSurfaceFrame,
  ): IAutoMovieSweepFrame {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      frame.normal,
    );
    const candidate: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      frame.forward,
    );
    const side: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(normal, candidate),
    );
    if (
      AutoMovieEngineVector3.length(normal) === 0 ||
      AutoMovieEngineVector3.length(side) === 0
    )
      throw new Error("Surface frame requires nonzero independent directions.");

    return {
      origin: { ...frame.origin },
      x: AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(side, normal),
      ),
      y: side,
      normal,
    };
  }

  /**
   * Place a prepared rigid triangle in a destination metre frame.
   *
   * Supply all three finite offsets in original order. The normalized heading
   * and plane normal determine the basis, and the target origin provides the
   * centroid. Retain the triangle size and return three newly owned points. A
   * invalid basis or unrepresentable placement raises an error. The result
   * supplies rigid points for the caller's separate support and reach checks.
   */
  export function placeSurfaceFrame(
    prepared: IAutoMoviePreparedSurfaceFrame,
    target: IAutoMovieSurfaceFrame,
  ): [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] {
    const basis: IAutoMovieSweepFrame = normalizeSurfaceFrame(target);
    const points: IAutoMovieVector3[] = prepared.offsets.map(
      (point: Readonly<IAutoMovieVector3>): IAutoMovieVector3 => {
        const out: IAutoMovieVector3 = {
          x: place(basis.origin.x, [
            point.x * basis.x.x,
            point.y * basis.y.x,
            point.z * basis.normal.x,
          ]),
          y: place(basis.origin.y, [
            point.x * basis.x.y,
            point.y * basis.y.y,
            point.z * basis.normal.y,
          ]),
          z: place(basis.origin.z, [
            point.x * basis.x.z,
            point.y * basis.y.z,
            point.z * basis.normal.z,
          ]),
        };
        return out;
      },
    );
    return [points[0], points[1], points[2]];
  }

  /**
   * Prepare exactly three finite, noncollinear metre points for rigid
   * placement. Their centroid is the origin, point 0 to point 1 is forward, and
   * the ordered edge cross product supplies the normal. Optional
   * referenceNormal chooses its sign; a zero or exactly perpendicular reference
   * refuses. It does not tilt the triangle. The result owns its coordinates
   * independently of subsequent input edits. Inputs whose differences or
   * coordinates overflow refuse; near-collinearity remains a binary64
   * conditioning limit.
   */
  export function prepareSurfaceFrame(
    points: readonly IAutoMovieVector3[],
    referenceNormal?: IAutoMovieVector3,
  ): IAutoMoviePreparedSurfaceFrame {
    if (points.length !== 3)
      throw new Error("Surface preparation requires exactly three points.");

    const first: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      points[1],
      points[0],
    );
    const second: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      points[2],
      points[0],
    );

    // Detects overflow of this code's own point differences, not an invalid
    // input.
    if (!representableVector(first) || !representableVector(second))
      throw new Error("Surface point differences overflow.");

    let normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      AutoMovieEngineVector3.normalize(first),
      AutoMovieEngineVector3.normalize(second),
    );
    if (referenceNormal !== undefined) {
      if (AutoMovieEngineVector3.length(referenceNormal) === 0)
        throw new Error("Surface reference normal must be nonzero.");

      const alignment: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.normalize(normal),
        AutoMovieEngineVector3.normalize(referenceNormal),
      );
      if (alignment === 0)
        throw new Error("Surface reference normal cannot select a normal sign.");
      if (alignment < 0) normal = AutoMovieEngineVector3.scale(normal, -1);
    }

    // Divide before addition so a representable centroid need not overflow its sum.
    const origin: IAutoMovieVector3 = {
      x: points[0].x / 3 + points[1].x / 3 + points[2].x / 3,
      y: points[0].y / 3 + points[1].y / 3 + points[2].y / 3,
      z: points[0].z / 3 + points[1].z / 3 + points[2].z / 3,
    };
    const basis: IAutoMovieSweepFrame = normalizeSurfaceFrame({
      origin,
      forward: first,
      normal,
    });
    const offsets: IAutoMovieVector3[] = points.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => {
        const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          point,
          origin,
        );
        const offset: IAutoMovieVector3 = {
          x: AutoMovieEngineVector3.dot(delta, basis.x),
          y: AutoMovieEngineVector3.dot(delta, basis.y),
          z: AutoMovieEngineVector3.dot(delta, basis.normal),
        };
        // Detects overflow of this code's own projection, not an invalid input.
        if (!representableVector(offset))
          throw new Error("Surface offsets overflow.");
        return offset;
      },
    );
    const frame: IAutoMovieSurfaceFrame = {
      origin: basis.origin,
      forward: basis.x,
      normal: basis.normal,
    };
    return {
      frame,
      offsets: [offsets[0], offsets[1], offsets[2]] as const,
    };
  }

  /**
   * Realize the public metre-valued bicubic recipe through its owning engine.
   * The polynomial kernel receives millimetres once and returns model metres.
   * Complete prior chunks survive a declared output budget; no source mesh is
   * read. Shared physical identities and actual global indices remain
   * unchanged. complete describes the retained patch domain, while
   * approximationQualified separately states whether the requested
   * field-to-triangle estimate was met. Retained coarse cells can preserve a
   * complete domain with approximation false; source-fit and normal
   * qualifications remain independent of both fields. After streaming ends,
   * unreferenced render vertices left by a local omission are compacted out.
   * Triangle ordinals and physical domain/ID pairs remain the same; only the
   * returned render indices and source-table slots are remapped. Requested
   * triangle parameters retain actual chart coordinates per corner, aligned
   * with triangle ordinals and primitiveRanges, through that compaction. A
   * shared render vertex can have different incident chart coordinates; these
   * records are not per-vertex UV0, skin weights or semantic surface addresses.
   * Optional patch coefficients are the actual post-binding kernel grids in mm,
   * filtered to patches with retained triangles. They let construction consume
   * that same field instead of re-evaluating a pre-binding recipe. Supply
   * Boolean retention flags before work starts. An omitted or false flag leaves
   * its associated optional buffer absent. Invalid model coefficients and
   * declarations keep their admission diagnostics, and the realized mesh
   * includes the independent retained patches.
   */
  export function realizeBicubicAtlas64(
    input: IAutoMovieBicubicAtlasGeometry,
    options: IAutoMovieRealizeBicubicAtlas64.IOptions = {},
  ): IAutoMovieRealizeBicubicAtlas64.IResult {
    let patchCoefficients: IAutoMovieBicubicAtlasTessellation64.ISummary["patchCoefficients"] =
      options.retainPatchCoefficients ? [] : undefined;
    const patchesWithCoefficients: Set<string> | undefined =
      patchCoefficients === undefined ? undefined : new Set();
    const admitted: IAutoMovieAdmitBicubicAtlas.IResult =
      admitBicubicAtlas(input);
    const triangleParameters: number[] | undefined =
      options.retainTriangleParameters ? [] : undefined;
    const mesh: IAutoMovieMesh = {
      positions: [],
      normals: [],
      indices: [],
      uvs: null,
      skin: null,
      physicalVertices: { sources: [], vertices: [] },
    };
    const primitiveRanges: IAutoMovieRealizeBicubicAtlas64.IPrimitiveRange[] = [];
    const diagnostics: string[] = [...admitted.diagnostics];
    const counts: IAutoMovieRealizeBicubicAtlas64.IResultCounts = {
      retainedCoarseCells: 0,
      omittedZeroAreaTriangles: 0,
      unresolvedVertexNormals: 0,
      maxErrorBoundMm: 0,
    };
    if (!admitted.patches.length)
      return {
        mesh,
        ...(triangleParameters === undefined ? {} : { triangleParameters }),
        ...(patchCoefficients === undefined ? {} : { patchCoefficients }),
        complete: false,
        approximationQualified: false,
        diagnostics,
        primitiveRanges,
        counts,
      };
    const slots: Map<number, number> = new Map(
      admitted.controls.map((id: number, slot: number): [number, number] => [
        id,
        slot,
      ]),
    );
    const iterator: Generator<
      IAutoMovieBicubicAtlasTessellation64.IChunk,
      IAutoMovieBicubicAtlasTessellation64.ISummary,
      void
    > = AutoMovieEngineCurve.tessellateBicubicAtlas64({
      ...(options.retainPatchCoefficients
        ? { retainPatchCoefficients: true }
        : {}),
      topologyDomain: input.topologyDomain,
      controlsMm: admitted.controls.map(
        (id: number): [number, number, number] => {
          const point: IAutoMovieBicubicAtlasGeometry["controls"][number] =
            input.controls[id]!;
          return [point.x * 1000, point.y * 1000, point.z * 1000];
        },
      ),
      patches: admitted.patches.map(
        (id: number): { id: string; controlIds: number[] } => ({
          id: input.patches[id]!.id,
          controlIds: input.patches[id]!.controlIds.map(
            (control: number): number => slots.get(control)!,
          ),
        }),
      ),
      boundaryAuthorities: admitted.boundaryAuthorities.map(
        (
          authority: NonNullable<
            IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
          >[number],
        ): NonNullable<
          IAutoMovieBicubicAtlasTessellation64.IInput["boundaryAuthorities"]
        >[number] => ({
          id: authority.id,
          controlIds: authority.controlIds.map(
            (id: number): number => slots.get(id)!,
          ) as [number, number, number, number],
        }),
      ),
      boundaryBindings: admitted.boundaryBindings,
      toleranceMm: input.tolerance * 1000,
      maxCells: input.maxCells,
      cellBudgetPolicy: input.cellBudgetPolicy,
      maxVerticesPerChunk: Math.min(4096, input.maxVertices),
      vertexOffset: 0,
      retainTriangleParameters: options.retainTriangleParameters,
    });
    const physical: Map<string, number> = new Map();
    let complete: boolean = admitted.patches.length === input.patches.length;
    let approximationQualified: boolean = false;
    try {
      let result: ReturnType<typeof iterator.next> = iterator.next();
      while (!result.done) {
        const chunk: IAutoMovieBicubicAtlasTessellation64.IChunk = result.value;
        const vertexCount: number = mesh.positions.length / 3;
        const addedVertices: number = chunk.positions.length / 3;
        const endVertex: number = vertexCount + addedVertices;
        if (endVertex > input.maxVertices) {
          complete = false;
          diagnostics.push(
            `resource-unprocessed: maxVertices before patch ${chunk.patch}`,
          );
          break;
        }
        if (
          chunk.vertexStart !== vertexCount ||
          chunk.positions.length !== chunk.normals.length ||
          addedVertices !== chunk.physicalVertexIds.length ||
          (triangleParameters !== undefined &&
            chunk.triangleParameters?.length !== chunk.indices.length * 2) ||
          chunk.indices.some(
            (index: number): boolean =>
              index < 0 || index >= endVertex,
          )
        )
          throw new Error(
            "Atlas engine violated append-only shared mesh identity",
          );
        const firstTriangle: number = mesh.indices!.length / 3;
        if (
          patchCoefficients !== undefined &&
          chunk.indices.length > 0 &&
          chunk.patchCoefficients !== undefined &&
          !patchesWithCoefficients!.has(chunk.patch)
        ) {
          patchesWithCoefficients!.add(chunk.patch);
          patchCoefficients.push({
            patch: chunk.patch,
            gridMm: chunk.patchCoefficients,
          });
        }
        for (const value of chunk.positions) mesh.positions.push(value);
        for (const value of chunk.normals) mesh.normals!.push(value);
        for (const value of chunk.indices) mesh.indices!.push(value);
        if (triangleParameters !== undefined)
          for (const value of chunk.triangleParameters!)
            triangleParameters.push(value);
        for (let i: number = 0; i < chunk.physicalVertexIds.length; i++) {
          const id: number = vertexCount + i;
          const identity: string = chunk.physicalVertexIds[i]!;
          let owner: number | undefined = physical.get(identity);
          if (owner === undefined) {
            owner = mesh.physicalVertices!.sources.length;
            physical.set(identity, owner);
            mesh.physicalVertices!.sources.push({
              domain: input.topologyDomain,
              id,
            });
          }
          mesh.physicalVertices!.vertices.push(owner);
        }
        for (const range of chunk.faceRanges)
          primitiveRanges.push({
            patch: chunk.patch,
            firstTriangle: firstTriangle + range.triangleStart,
            triangleCount: range.triangleCount,
            u0: range.u0,
            u1: range.u1,
            v0: range.v0,
            v1: range.v1,
            approximationBoundMm: range.approximationBoundMm,
          });
        counts.retainedCoarseCells += chunk.counts.retainedCoarseCells;
        counts.omittedZeroAreaTriangles += chunk.counts.omittedZeroAreaTriangles;
        counts.unresolvedVertexNormals += chunk.counts.unresolvedVertexNormals;
        counts.maxErrorBoundMm = Math.max(
          counts.maxErrorBoundMm,
          chunk.counts.maxErrorBoundMm,
        );
        for (const diagnostic of chunk.diagnostics) diagnostics.push(diagnostic);
        result = iterator.next();
      }
      if (result.done) {
        if (patchCoefficients !== undefined) {
          const retained: Set<string> = new Set(
            primitiveRanges.map(
              (range: IAutoMovieRealizeBicubicAtlas64.IPrimitiveRange): string =>
                range.patch,
            ),
          );
          patchCoefficients = (result.value.patchCoefficients ?? []).filter(
            (
              patch: NonNullable<
                IAutoMovieBicubicAtlasTessellation64.ISummary["patchCoefficients"]
              >[number],
            ): boolean => retained.has(patch.patch),
          );
        }
        complete &&= result.value.omittedPatches === 0;
        approximationQualified = result.value.approximationQualified && complete;
        for (const diagnostic of result.value.diagnostics)
          diagnostics.push(diagnostic);
      }
    } finally {
      iterator.return({
        patches: 0,
        omittedPatches: 0,
        approximationQualified: false,
        retainedCoarseCells: 0,
        vertices: 0,
        triangles: 0,
        diagnostics: [],
      });
    }
    if (!complete || counts.omittedZeroAreaTriangles || !mesh.indices!.length) {
      // Streaming consumers may still refer to earlier suffixes, so compaction
      // belongs after generator completion/cancellation, never inside a chunk.
      const vertexCount: number = mesh.positions.length / 3,
        remap: Float64Array = new Float64Array(vertexCount).fill(-1);
      for (const index of mesh.indices!) remap[index] = 0;
      let retained: number = 0;
      for (let old: number = 0; old < vertexCount; old++)
        if (remap[old] === 0) {
          remap[old] = retained;
          for (let axis: number = 0; axis < 3; axis++) {
            mesh.positions[retained * 3 + axis] = mesh.positions[old * 3 + axis]!;
            mesh.normals![retained * 3 + axis] = mesh.normals![old * 3 + axis]!;
          }
          mesh.physicalVertices!.vertices[retained] =
            mesh.physicalVertices!.vertices[old]!;
          retained++;
        }
      if (retained !== vertexCount) {
        for (let i: number = 0; i < mesh.indices!.length; i++)
          mesh.indices![i] = remap[mesh.indices![i]!]!;
        mesh.positions.length = retained * 3;
        mesh.normals!.length = retained * 3;
        mesh.physicalVertices!.vertices.length = retained;
        remap.fill(-1);
        const sources: NonNullable<
          IAutoMovieMesh["physicalVertices"]
        >["sources"] = [];
        for (let i: number = 0; i < retained; i++) {
          const original: number | null = mesh.physicalVertices!.vertices[i]!;
          if (original === null)
            throw new Error(
              "Generated atlas vertices require explicit physical ownership",
            );
          if (remap[original] === -1) {
            remap[original] = sources.length;
            sources.push(mesh.physicalVertices!.sources[original]!);
          }
          mesh.physicalVertices!.vertices[i] = remap[original]!;
        }
        mesh.physicalVertices!.sources = sources;
        diagnostics.push(
          `Omitted ${vertexCount - retained} unreferenced generated render vertices after local omissions; retained physical identities and triangle ordinals are unchanged`,
        );
      }
    }
    return {
      mesh,
      ...(patchCoefficients === undefined ? {} : { patchCoefficients }),
      ...(triangleParameters === undefined ? {} : { triangleParameters }),
      complete,
      approximationQualified,
      diagnostics,
      primitiveRanges,
      counts,
    };
  }

  /**
   * Resolve a geometry recipe to its mesh and processing diagnostics.
   *
   * Mesh input is returned by reference. A primitive produces fresh arrays and
   * follows the dimension rule in {@link tessellate}. The default `display` mode
   * returns the retained mesh of a partially processed bicubic atlas. Use
   * `complete` to require a fully processed atlas. Completion describes recipe
   * processing.
   *
   * @param geometry The mesh, primitive or atlas recipe to resolve.
   * @param requirement Atlas processing requirement, defaulting to `display`.
   * @returns The mesh, processing completion and diagnostics.
   * @throws Error for an invalid primitive, unknown recipe or incomplete atlas
   *   requested in `complete` mode.
   */
  export function realizeGeometry(
    geometry: IAutoMovieGeometry,
    requirement: "complete" | "display" = "display",
  ): IAutoMovieRealizeGeometry.IResult {
    switch (geometry.type) {
      case "primitive":
        return {
          mesh: tessellateToMesh(geometry.shape),
          complete: true,
          diagnostics: [],
        };
      case "mesh":
        return { mesh: geometry.mesh, complete: true, diagnostics: [] };
      case "bicubic-atlas": {
        const realized: IAutoMovieRealizeBicubicAtlas64.IResult =
          realizeBicubicAtlas64(geometry);
        if (requirement === "complete" && !realized.complete)
          throw new Error(
            `Bicubic atlas processing is incomplete: ${realized.diagnostics.join("; ")}`,
          );
        return realized;
      }
      default:
        throw new Error("Unknown public geometry recipe");
    }
  }

  /**
   * Compose one Catmull-Clark step over sparse source stencils.
   *
   * Supply one source stencil per vertex of the admitted topology. New maps
   * hold vertex, edge and face-point coefficients in the same order as
   * {@link refineSubdivisionPoints}. Each key addresses the original source
   * basis.
   */
  export function refineSubdivisionStencils(
    topology: IAutoMovieSubdivisionTopology,
    source: ReadonlyArray<ReadonlyMap<number, number>>,
  ): Array<Map<number, number>> {
    const count: number = topology.vertexCount;
    const edges: number = topology.edgeSharpness.length;
    const faceBase: number = count + edges;
    const output: Array<Map<number, number>> = Array.from(
      { length: faceBase + topology.faceOffsets.length - 1 },
      (): Map<number, number> => new Map(),
    );
    function add(
      row: Map<number, number>,
      input: ReadonlyMap<number, number>,
      weight: number,
    ): void {
      if (weight === 0) return;
      for (const [index, value] of input)
        row.set(index, (row.get(index) ?? 0) + value * weight);
    }
    for (let f: number = 0; f < topology.faceOffsets.length - 1; f++) {
      const begin: number = topology.faceOffsets[f]!;
      const end: number = topology.faceOffsets[f + 1]!;
      const weight: number = 1 / (end - begin);
      for (let c: number = begin; c < end; c++)
        add(
          output[faceBase + f]!,
          source[topology.faceVertices[c]!]!,
          weight,
        );
    }
    for (let e: number = 0; e < edges; e++) {
      const smooth: number = subdivisionEdgeSmoothness(
        topology.edgeSharpness[e]!,
      );
      const row: Map<number, number> = output[count + e]!;
      const endpoint: number = (2 - smooth) / 4;
      add(row, source[topology.edgeVertices[2 * e]!]!, endpoint);
      add(row, source[topology.edgeVertices[2 * e + 1]!]!, endpoint);
      if (smooth !== 0) {
        const face: number = smooth / 4;
        add(
          row,
          output[faceBase + topology.cornerFaces[topology.edgeCorners[2 * e]!]!]!,
          face,
        );
        add(
          row,
          output[
            faceBase + topology.cornerFaces[topology.edgeCorners[2 * e + 1]!]!
          ]!,
          face,
        );
      }
    }
    for (let v: number = 0; v < count; v++) {
      const fanEdges: number[] = topology.fanEdges.slice(
        topology.fanEdgeOffsets[v],
        topology.fanEdgeOffsets[v + 1],
      );
      const corners: number[] = topology.fanCorners.slice(
        topology.fanCornerOffsets[v],
        topology.fanCornerOffsets[v + 1],
      );
      const mask: IAutoMovieSubdivisionVertexMask = subdivisionVertexMask(
        fanEdges.map((e: number): number => topology.edgeSharpness[e]!),
        corners.length,
      );
      const row: Map<number, number> = output[v]!;
      add(row, source[v]!, mask.vertex);
      fanEdges.forEach((e: number, k: number): void => {
        const far: number =
          topology.edgeVertices[2 * e]! + topology.edgeVertices[2 * e + 1]! - v;
        add(row, source[far]!, mask.edges[k]!);
      });
      corners.forEach((c: number, k: number): void => {
        add(row, output[faceBase + topology.cornerFaces[c]!]!, mask.faces[k]!);
      });
    }
    return output;
  }

  /**
   * Recompute boxes inside an existing hierarchy partition.
   *
   * Supply one replacement for every original leaf entry, in the same common
   * metre frame. The callback owns the replacement records. Recompute each leaf
   * union and then each parent union. The result has new nodes and leaf arrays
   * with the original traversal layout, including entries whose current
   * geometry is degenerate.
   */
  export function refitMeshQueryHierarchy<
    T extends IAutoMovieMeshQueryHierarchy.IEntry,
    U extends IAutoMovieMeshQueryHierarchy.IEntry,
  >(
    source: IAutoMovieMeshQueryHierarchy<T>,
    replace: (entry: T) => U,
  ): IAutoMovieMeshQueryHierarchy<U> {
    if (source.type === "leaf") {
      const triangles: U[] = source.triangles.map(replace);
      const low: number[] = [Infinity, Infinity, Infinity];
      const high: number[] = [-Infinity, -Infinity, -Infinity];
      for (const entry of triangles)
        for (let axis: number = 0; axis < 3; axis++) {
          low[axis] = Math.min(low[axis]!, entry.low[axis]!);
          high[axis] = Math.max(high[axis]!, entry.high[axis]!);
        }
      return { type: "leaf", low, high, triangles };
    }

    const left: IAutoMovieMeshQueryHierarchy<U> = refitMeshQueryHierarchy(
      source.left,
      replace,
    );
    const right: IAutoMovieMeshQueryHierarchy<U> = refitMeshQueryHierarchy(
      source.right,
      replace,
    );
    const low: number[] = [0, 1, 2].map((axis: number): number =>
      Math.min(left.low[axis]!, right.low[axis]!),
    );
    const high: number[] = [0, 1, 2].map((axis: number): number =>
      Math.max(left.high[axis]!, right.high[axis]!),
    );
    return { type: "branch", low, high, left, right };
  }

  /**
   * Select the triangle patch on the inward side of an oriented boundary.
   *
   * Supply consistently wound manifold triangles and a loop of distinct
   * vertices winding like the selected faces. All vertex identities are
   * nonnegative safe integers. The traversal uses connectivity, with each
   * directed loop edge on its selected face. Missing boundary edges, a
   * nonseparating loop or an outside free edge raise errors. Return original
   * triangle ordinals in ascending order.
   */
  export function selectTriangleRegion(
    props: IAutoMovieSelectTriangleRegion.IProps,
  ): number[] {
    const { indices, boundary }: typeof props = props;
    function invalidIndex(index: number): boolean {
      return index < 0;
    }
    if (
      indices.length % 3 !== 0 ||
      boundary.length < 3 ||
      new Set(boundary).size !== boundary.length ||
      indices.findIndex(invalidIndex) !== -1 ||
      boundary.findIndex(invalidIndex) !== -1
    )
      throw new Error(
        "A triangle region needs complete triangles and distinct boundary vertices with nonnegative indices.",
      );
    const barriers: Set<string> = new Set(
      boundary.map((a: number, i: number): string =>
        AutoMovieEngineSolidMeshConstraints.pairKey(
          a,
          boundary[(i + 1) % boundary.length]!,
        ),
      ),
    );
    const edges: Map<string, IEdgeUse[]> = new Map();
    const triangleEdges: string[][] = [];
    for (let i: number = 0; i < indices.length; i += 3) {
      const face: readonly [number, number, number] = [
        indices[i]!,
        indices[i + 1]!,
        indices[i + 2]!,
      ];
      if (face[0] === face[1] || face[1] === face[2] || face[2] === face[0])
        throw new Error(
          "A region source triangle must have three distinct vertices.",
        );
      const identities: string[] = [];
      for (let j: number = 0; j < 3; j++) {
        const a: number = face[j]!;
        const b: number = face[(j + 1) % 3]!;
        const identity: string = AutoMovieEngineSolidMeshConstraints.pairKey(
          a,
          b,
        );
        identities.push(identity);
        const incident: IEdgeUse[] = edges.get(identity) ?? [];
        if (
          incident.length === 2 ||
          incident.some((edge: IEdgeUse): boolean => edge.a === a)
        )
          throw new Error(
            "A region source must have consistently wound manifold edges.",
          );
        incident.push({ triangle: i / 3, a, b });
        edges.set(identity, incident);
      }
      triangleEdges.push(identities);
    }
    const pending: number[] = [];
    for (let i: number = 0; i < boundary.length; i++) {
      const a: number = boundary[i]!;
      const b: number = boundary[(i + 1) % boundary.length]!;
      const inward: IEdgeUse | undefined = edges
        .get(AutoMovieEngineSolidMeshConstraints.pairKey(a, b))
        ?.find((edge: IEdgeUse): boolean => edge.a === a && edge.b === b);
      if (inward === undefined)
        throw new Error(
          "Every oriented region boundary edge must belong to its selected surface.",
        );
      pending.push(inward.triangle);
    }
    const selected: Set<number> = new Set();
    for (let i: number = 0; i < pending.length; i++) {
      const triangle: number = pending[i]!;
      if (selected.has(triangle)) continue;
      selected.add(triangle);
      for (const identity of triangleEdges[triangle]!) {
        if (barriers.has(identity)) continue;
        const incident: IEdgeUse[] = edges.get(identity)!;
        if (incident.length === 1)
          throw new Error(
            "A region boundary must not select an outside free edge.",
          );
        for (const neighbour of incident)
          if (!selected.has(neighbour.triangle)) pending.push(neighbour.triangle);
      }
    }
    for (const identity of barriers)
      if (
        edges
          .get(identity)!
          .filter((edge: IEdgeUse): boolean => selected.has(edge.triangle))
          .length !== 1
      )
        throw new Error(
          "A region boundary must separate one connected surface patch.",
        );
    return [...selected].sort((a: number, b: number): number => a - b);
  }

  /**
   * Build sparse frozen-metric bending rows for a quad level.
   *
   * Split every quad on diagonal 0–2. Cotangent stiffness, barycentric area
   * mass and one common energy normalization define the frozen metric. A
   * degenerate triangle or a vertex with no positive area raises an error. Each
   * returned map holds the source vertex coefficients of one row.
   */
  export function subdivisionBendingRows(
    level: IAutoMovieSubdivisionLevel,
  ): Array<Map<number, number>> {
    const count: number = level.topology.vertexCount;
    const mass: number[] = new Array<number>(count).fill(0);
    const rows: Array<Map<number, number>> = Array.from(
      { length: count },
      (): Map<number, number> => new Map(),
    );
    function point(i: number): [number, number, number] {
      return level.positions.slice(
        3 * i,
        3 * i + 3,
      ) as [number, number, number];
    }
    function subtract(a: number[], b: number[]): number[] {
      return a.map((value: number, axis: number): number => value - b[axis]!);
    }
    function dot(a: number[], b: number[]): number {
      return a.reduce(
        (sum: number, value: number, axis: number): number =>
          sum + value * b[axis]!,
        0,
      );
    }
    function add(i: number, j: number, weight: number): void {
      rows[i]!.set(i, (rows[i]!.get(i) ?? 0) + weight);
      rows[i]!.set(j, (rows[i]!.get(j) ?? 0) - weight);
    }
    for (let f: number = 0; f < level.topology.faceVertices.length; f += 4) {
      const vertices: number[] = level.topology.faceVertices.slice(f, f + 4);
      for (const triangle of [
        [vertices[0]!, vertices[1]!, vertices[2]!],
        [vertices[0]!, vertices[2]!, vertices[3]!],
      ]) {
        const positions: number[][] = triangle.map(point);
        const u: number[] = subtract(positions[1]!, positions[0]!);
        const v: number[] = subtract(positions[2]!, positions[0]!);
        const area2: number = Math.hypot(
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        );
        if (area2 <= 0)
          throw new Error("fitting metric contains a degenerate triangle");
        const vertexArea: number = area2 / 6;
        for (let k: number = 0; k < 3; k++) {
          mass[triangle[k]!]! += vertexArea;
          const a: number = triangle[(k + 1) % 3]!;
          const b: number = triangle[(k + 2) % 3]!;
          const left: number[] =
            k === 0 ? u : subtract(positions[(k + 1) % 3]!, positions[k]!);
          const right: number[] =
            k === 0 ? v : subtract(positions[(k + 2) % 3]!, positions[k]!);
          const cot: number = dot(left, right) / area2 / 2;
          add(a, b, cot);
          add(b, a, cot);
        }
      }
    }
    let scale: number = 0;
    rows.forEach((row: Map<number, number>, i: number): void => {
      if (mass[i]! <= 0)
        throw new Error(`fitting metric vertex ${i} has no area`);
      for (const weight of row.values())
        scale += (weight * weight) / mass[i]! / count;
    });
    if (scale <= 0) throw new Error("fitting metric has no bending energy");
    rows.forEach((row: Map<number, number>, i: number): void => {
      const divisor: number = Math.sqrt(mass[i]! * scale);
      for (const [index, weight] of row) row.set(index, weight / divisor);
    });
    return rows;
  }

  /**
   * The triangle index run a mesh carries, refused rather than read past its
   * end.
   *
   * An index array that is not a whole number of triangles, or that names a
   * vertex the mesh does not carry, would otherwise read `undefined` and emit
   * `NaN` positions and a `NaN` volume that no downstream check attributes back
   * to the malformed input. A mesh without indices is read as consecutive
   * triangles `0, 1, 2, ...` over its vertices.
   *
   * Positions are not checked for finiteness; callers that need coordinates
   * check them separately.
   *
   * @param mesh Mesh to read.
   * @param label Name the error messages give the mesh.
   * @returns The mesh's own `indices` array, not a copy, or a new consecutive
   *   run when it has none; callers must not mutate it.
   * @throws Error when positions are not whole xyz triples, indices are not
   *   whole triangles, or an index is not a safe integer inside the vertex
   *   range.
   */
  export function triangleIndicesOf(
    mesh: IAutoMovieMesh,
    label: string,
  ): number[] {
    if (mesh.positions.length % 3 !== 0)
      throw new Error(`${label} needs positions in whole xyz triples`);
    const vertices: number = mesh.positions.length / 3;
    const indices: number[] =
      mesh.indices ??
      Array.from(
        { length: vertices },
        (_: unknown, index: number): number => index,
      );
    if (indices.length % 3 !== 0)
      throw new Error(`${label} needs triangle indices in threes`);
    // A vertex index is a whole number inside the vertex range.
    for (const index of indices)
      if (Math.trunc(index) !== index || index < 0 || index >= vertices)
        throw new Error(`${label} indexes a vertex the mesh does not carry`);
    return indices;
  }

  /**
   * Count components of used triangle vertices under their exact index
   * identity. Coincident positions with different indices stay separate. Unused
   * vertices contribute no component, and an empty triangle population returns
   * zero. Coordinates, winding, area and physical-source aliases do not change
   * this index graph. The result certifies no surface manifoldness or anatomy.
   *
   * @param mesh Borrowed indexed or consecutive-triangle mesh; positions supply
   *   only the vertex count.
   * @returns Components containing at least one triangle, including degenerate
   *   triangles.
   * @throws The canonical triangleIndicesOf refusal for malformed xyz/index
   *   cardinality or out-of-range indices; coordinate finiteness is not needed
   *   for this graph.
   */
  export function countMeshComponents(mesh: IAutoMovieMesh): number {
    const indices: number[] = triangleIndicesOf(mesh, "mesh components");
    const count: number = mesh.positions.length / 3;
    const parent: number[] = Array.from(
      { length: count },
      (_: unknown, i: number): number => i,
    );

    /*
     * Compress the same exact-index parent paths as the original Human test.
     */
    function find(i: number): number {
      let root: number = i;
      while (parent[root] !== root) root = parent[root]!;
      while (parent[i] !== root) {
        const next: number = parent[i]!;
        parent[i] = root;
        i = next;
      }
      return root;
    }

    // Preserve the original three-edge union order for every used triangle.
    for (let t: number = 0; t + 2 < indices.length; t += 3)
      for (let e: number = 0; e < 3; ++e) {
        const a: number = indices[t + e]!;
        const b: number = indices[t + ((e + 1) % 3)]!;
        parent[find(a)] = find(b);
      }
    const components: Set<number> = new Set();
    for (let t: number = 0; t < indices.length; t += 3)
      components.add(find(indices[t]!));
    return components.size;
  }

  /**
   * Locate triangle and edge defects in a borrowed indexed or nonindexed mesh.
   *
   * Use complete XYZ and corner triples, including typed arrays. Referenced
   * vertex ordinals are safe integers in range, and the positive finite weld
   * factor must place every coordinate in a finite cell. The optional positive
   * finite sliver threshold measures longest edge divided by altitude.
   * Collinear triangles on three distinct cells have infinite aspect.
   *
   * A lattice-collapsed triangle contributes a degenerate defect. Other
   * triangles expose open, inconsistent and nonmanifold edges through their
   * cell incidence. The first incident triangle owns each defective edge.
   * Defects follow triangle order, with a triangle defect before its edges and
   * edges following traversal order.
   */
  export function measureMeshDefects(
    mesh: IAutoMovieMeasureMeshDefects.IMesh,
    options?: IAutoMovieMeasureMeshDefects.IOptions,
  ): IAutoMovieMeshDefect[] {
    /*
     * Flat xyz buffer, read in place.
     */
    const positions: ArrayLike<number> = mesh.positions;

    /*
     * Triangle corners, or null when every three vertices are one triangle.
     */
    const indices: ArrayLike<number> | null = mesh.indices;

    /*
     * Lattice cells per unit of length.
     */
    const weld: number = options?.weld ?? AutoMovieEngineMeshWeldGrid;

    /*
     * Aspect limit, or undefined when slivers are not asked about.
     */
    const sliver: number | undefined = options?.sliver;

    // Refuse malformed buffers and options before anything is allocated.
    if (positions.length % 3 !== 0)
      throw new Error(
        `measureAutoMovieMeshDefects: positions hold ${positions.length} components, not whole xyz triples`,
      );

    /*
     * Vertices in the position buffer.
     */
    const vertexCount: number = positions.length / 3;

    /*
     * Triangle corners in the index run, or in the position run for a non-indexed
     * list.
     */
    const cornerCount: number = indices === null ? vertexCount : indices.length;
    if (cornerCount % 3 !== 0)
      throw new Error(
        `measureAutoMovieMeshDefects: ${cornerCount} triangle corners are not in threes`,
      );
    if (weld <= 0)
      throw new Error(
        `measureAutoMovieMeshDefects: weld ${weld} is not a positive cell count`,
      );
    if (sliver !== undefined && sliver <= 0)
      throw new Error(
        `measureAutoMovieMeshDefects: sliver limit ${sliver} is not a positive aspect`,
      );

    // Every packed key is at most `vertexCount * vertexCount - 1`, so the keys are exact integers only while that square is a safe integer.
    if (vertexCount * vertexCount > Number.MAX_SAFE_INTEGER)
      throw new Error(
        `measureAutoMovieMeshDefects: ${vertexCount} vertices exceed the 94906265 that edge keys stay exact for`,
      );

    /*
     * The stored vertex index at a corner slot, which for a non-indexed list is
     * the slot itself.
     */
    function vertexAt(slot: number): number {
      return indices === null ? slot : indices[slot]!;
    }

    /*
     * Welded corner id of every vertex.
     */
    const cellOf: Int32Array = weldCells(positions, vertexCount, weld);

    /*
     * Triangles in the measured run.
     */
    const triangleCount: number = cornerCount / 3;

    /*
     * Shape state per triangle: `SOUND`, `DEGENERATE` or `SLIVER`.
     */
    const shape: Uint8Array = new Uint8Array(triangleCount);

    /*
     * Per corner slot, the ordinal of the edge leaving that corner; unread for a
     * degenerate triangle.
     */
    const edgeOf: Int32Array = new Int32Array(cornerCount);

    /*
     * Edge ordinal by packed pair of welded ids, lower id first.
     */
    const edges: Map<number, number> = new Map();

    /*
     * Per edge ordinal, how many triangles use the edge.
     */
    const uses: number[] = [];

    /*
     * Per edge ordinal, how many of those uses run from the lower welded id to
     * the higher.
     */
    const forward: number[] = [];

    /*
     * The current triangle's stored vertex indices, reused across triangles.
     */
    const corner: [number, number, number] = [0, 0, 0];

    /*
     * The current triangle's welded ids, reused across triangles.
     */
    const cell: [number, number, number] = [0, 0, 0];

    // Census: classify each triangle's shape and count every edge's uses and directions.
    for (let triangle: number = 0; triangle < triangleCount; ++triangle) {
      for (let k: number = 0; k < 3; ++k) {
        /*
         * Stored vertex index of this corner, admitted before it addresses a
         * buffer.
         */
        const vertex: number = vertexAt(3 * triangle + k);
        if (vertex < 0 || vertex >= vertexCount)
          throw new Error(
            `measureAutoMovieMeshDefects: index ${vertex} at corner ${3 * triangle + k} is not one of the ${vertexCount} vertices`,
          );
        corner[k] = vertex;
        cell[k] = cellOf[vertex]!;
      }

      // Two corners in one cell leave no triangle and no edge between them, so the triangle stays out of the edge table.
      if (cell[0] === cell[1] || cell[1] === cell[2] || cell[2] === cell[0]) {
        shape[triangle] = DEGENERATE;
        continue;
      }
      for (let k: number = 0; k < 3; ++k) {
        /*
         * Welded id the edge leaves.
         */
        const from: number = cell[k]!;

        /*
         * Welded id the edge reaches.
         */
        const to: number = cell[(k + 1) % 3]!;

        /*
         * Ordinal of the undirected edge, new when it equals the count so far.
         */
        const edge: number = intern(
          edges,
          Math.min(from, to) * vertexCount + Math.max(from, to),
        );
        if (edge === uses.length) {
          uses.push(0);
          forward.push(0);
        }
        uses[edge] = uses[edge]! + 1;
        if (from < to) forward[edge] = forward[edge]! + 1;
        edgeOf[3 * triangle + k] = edge;
      }
      if (
        sliver !== undefined &&
        aspectOf(positions, corner[0], corner[1], corner[2]) > sliver
      )
        shape[triangle] = SLIVER;
    }

    /*
     * The located defects, in the documented order.
     */
    const defects: IAutoMovieMeshDefect[] = [];

    /*
     * Per edge ordinal, 1 once its first using triangle is reached, so a
     * defective edge is listed there only.
     */
    const listed: Uint8Array = new Uint8Array(uses.length);

    // Emission: walking triangles in ascending order puts every defect at its first carrying triangle.
    for (let triangle: number = 0; triangle < triangleCount; ++triangle) {
      /*
       * First corner slot of this triangle.
       */
      const base: number = 3 * triangle;
      if (shape[triangle] !== SOUND)
        defects.push({
          kind: shape[triangle] === DEGENERATE ? "degenerate" : "sliver",
          vertices: [vertexAt(base), vertexAt(base + 1), vertexAt(base + 2)],
        });
      if (shape[triangle] === DEGENERATE) continue;
      for (let k: number = 0; k < 3; ++k) {
        /*
         * Ordinal of the edge leaving corner `k`.
         */
        const edge: number = edgeOf[base + k]!;
        if (listed[edge] === 1) continue;
        listed[edge] = 1;

        /*
         * The edge's defect class, or null for a sound edge.
         */
        const kind: IAutoMovieMeshDefect.Kind | null = edgeKindOf(
          uses[edge]!,
          forward[edge]!,
        );
        if (kind === null) continue;

        // The first using triangle names the edge's two ends by its own stored indices and traversal.
        defects.push({
          kind,
          vertices: [vertexAt(base + k), vertexAt(base + ((k + 1) % 3))],
        });
      }
    }
    return defects;
  }

  /**
   * Report every pair of a model's mesh parts whose surfaces cross, measured
   * where the parts actually sit in the model's frame.
   *
   * Each mesh part is first carried into the model frame by its own transform
   * and, when attached to a bone the rest pose resolves, by that bone's rest
   * placement, the placement `modelPartMatrices` owns; a part with neither
   * keeps its coordinates exactly. Bicubic recipes use the canonical engine's
   * retained finite mesh, including declared partial output; primitives and
   * unrecognized geometry remain outside this mesh crossing query. A pair
   * appears once, in model part order, only when at least one triangle on
   * either side is crossed, with each side's crossed triangle count and their
   * combined coplanar count. Touching is not crossing: the underlying
   * `AutoMovieEngineMeshCrossingQuery.measure` test is strict, so shells
   * meeting along a seam do not report.
   *
   * An empty result does not mean a healthy model, nor a full one a broken one.
   * A layered character rests with shells inside each other on purpose: the
   * eyeball inside the lid, lashes rooted in skin, the tongue against the
   * teeth. What carries information is the change from a rest pose, so a caller
   * measures its own rest pose once and compares. The report is geometry, not
   * acceptance: crossed triangles hidden inside a closed shell and visible once
   * it opens look the same here, and that judgement stays with rendered
   * review.
   *
   * `withinParts` also measures each part against itself, adding before that
   * part's pairs one entry whose `part` and `other` are both that part,
   * counting its triangles that another triangle of the same part crosses. That
   * is for a continuous skin partitioned into segments, where a fold swallowing
   * its own crease is exactly the penetration the partition exists to find; the
   * same strict rules apply, so a triangle against itself and neighbours
   * sharing an edge or corner without folding are touching. Throws, naming the
   * part, on a mesh part whose index buffer is malformed, and passes on the
   * crossing measure's own refusals.
   *
   * @param model A built model, whatever composed it.
   * @param options `withinParts` also counts each part against itself.
   * @returns One entry per crossing pair, empty when nothing crosses.
   */
  export function measureModelCrossings(
    model: IAutoMovieModel,
    options: IAutoMovieMeasureModelCrossings.IOptions = {},
  ): IAutoMovieModelCrossing[] {
    const matrices: Map<IAutoMovieModelPart, number[] | null> =
      AutoMovieEngineModel.partMatrices(model);
    const parts: IPlacedPart[] = [];
    for (const part of model.parts) {
      if (part.geometry.type !== "mesh" && part.geometry.type !== "bicubic-atlas")
        continue;
      const mesh: IAutoMovieMesh = placeModelPartMesh(
        realizeGeometry(part.geometry).mesh,
        matrices.get(part) ?? null,
        `model crossing part "${part.id}"`,
      );
      parts.push({ id: part.id, mesh, ...bounds(mesh) });
    }
    const contacts: IAutoMovieModelCrossing[] = [];
    for (let first: number = 0; first < parts.length; first++) {
      const here: IPlacedPart = parts[first]!;
      if (options.withinParts === true) {
        const own: IAutoMovieMeshCrossing[] =
          AutoMovieEngineMeshCrossingQuery.measure(here.mesh, here.mesh);
        if (own.length > 0)
          contacts.push({
            part: here.id,
            other: here.id,
            triangles: own.length,
            otherTriangles: own.length,
            coplanar: own.filter(
              (entry: IAutoMovieMeshCrossing): boolean => entry.coplanar,
            ).length,
          });
      }
      for (let second: number = first + 1; second < parts.length; second++) {
        const there: IPlacedPart = parts[second]!;
        if (
          [0, 1, 2].some(
            (axis: number): boolean =>
              here.high[axis]! < there.low[axis]! ||
              here.low[axis]! > there.high[axis]!,
          )
        )
          continue;
        const ours: IAutoMovieMeshCrossing[] =
          AutoMovieEngineMeshCrossingQuery.measure(here.mesh, there.mesh);
        const theirs: IAutoMovieMeshCrossing[] =
          AutoMovieEngineMeshCrossingQuery.measure(there.mesh, here.mesh);
        if (ours.length === 0 && theirs.length === 0) continue;
        contacts.push({
          part: here.id,
          other: there.id,
          triangles: ours.length,
          otherTriangles: theirs.length,
          coplanar:
            ours.filter(
              (entry: IAutoMovieMeshCrossing): boolean => entry.coplanar,
            ).length +
            theirs.filter(
              (entry: IAutoMovieMeshCrossing): boolean => entry.coplanar,
            ).length,
        });
      }
    }
    return contacts;
  }

  /**
   * Separate an ordered mesh sequence along one positive local axis, retaining
   * every shape, normal and transverse coordinate. Each earlier/later pair
   * passes an axial bound or complete projected overlap. A signed minimum g
   * imposes t[later]-t[earlier] >= clearance-g. A forward longest-path pass
   * satisfies all pair constraints without an iterative collision correction or
   * a guessed size. Translations are nondecreasing before their common
   * half-range is subtracted; the first/last translations therefore balance
   * around zero. Already separated input has zero travel. Returned meshes own
   * their buffers.
   *
   * Mesh coordinates and nonnegative clearance use metres. Input order is the
   * requested order, not an inferred spatial sort. The same ray-parallel limit
   * as measureMeshClearance applies; this does not pack arbitrary volumes
   * around corners or preserve an external path after separation.
   *
   * @throws Error for malformed triangles, a negative clearance, an invalid
   *   axis, or arithmetic that overflows translations or positions.
   */
  export function separateMeshSequence(
    meshes: readonly IAutoMovieMesh[],
    axis: "x" | "y" | "z",
    clearance: number = 0,
  ): IAutoMovieMesh[] {
    const depth: number = { x: 0, y: 1, z: 2 }[axis];
    if (clearance < 0)
      throw new Error("Mesh separation clearance must be nonnegative.");
    const intervals: ISeparateMeshSequenceInterval[] = meshes.map(
      (mesh: IAutoMovieMesh): { minimum: number; maximum: number } => {
        triangleIndicesOf(mesh, "Mesh clearance (complete triangle buffers)");
        let minimum: number = Infinity;
        let maximum: number = -Infinity;
        for (let i: number = depth; i < mesh.positions.length; i += 3) {
          minimum = Math.min(minimum, mesh.positions[i]!);
          maximum = Math.max(maximum, mesh.positions[i]!);
        }
        return { minimum, maximum };
      },
    );
    const travel: number[] = new Array<number>(meshes.length).fill(0);
    for (let later: number = 1; later < meshes.length; later++) {
      travel[later] = travel[later - 1]!;
      for (let earlier: number = 0; earlier < later; earlier++) {
        // Nondecreasing translations only enlarge an already-clear depth gap.
        // This conservative interval proof avoids clipping distant pairs while
        // retaining all close and overlapping pairs, including non-neighbours.
        if (intervals[later]!.minimum - intervals[earlier]!.maximum >= clearance)
          continue;
        for (const { minimum } of measureMeshClearance(
          meshes[later]!,
          meshes[earlier]!,
          axis,
        ))
          travel[later] = Math.max(
            travel[later]!,
            travel[earlier]! + (clearance - minimum),
          );
      }
      // Accumulated finite translations can overflow binary64.
      if (AutoMovieEngineMath.overflowsBinary64(travel[later]!))
        throw new Error("Mesh separation translation overflows.");
    }
    const centre: number = (travel.at(-1) ?? 0) / 2;
    return meshes.map((mesh: IAutoMovieMesh, index: number): IAutoMovieMesh => {
      const result: IAutoMovieMesh = structuredClone(mesh);
      for (let i: number = depth; i < result.positions.length; i += 3) {
        result.positions[i] += travel[index]! - centre;
        if (AutoMovieEngineMath.overflowsBinary64(result.positions[i]!))
          throw new Error("Mesh separation positions overflow.");
      }
      return result;
    });
  }

  /**
   * Refine polygon cages into ordered Catmull-Clark quads and evaluate their
   * limits.
   *
   * Choose one through six whole refinement levels. The first level emits one
   * quad per original corner. Each later level emits four per quad. Boundary
   * edges follow edge-only interpolation and semi-sharp crease weights decay as
   * refinement proceeds.
   *
   * The returned positions and limit positions are in cage-local metres. Limit
   * normals and indexed UVs are face-varying. UV chart boundaries stay pinned,
   * and the source-face parameters retain their cage identities. Unresolved
   * normals and unrepresentable output arithmetic throw.
   *
   * @param props The authored cage and number of refinement levels.
   * @returns The generated surface with positions, normals, UVs and parameters.
   */
  export function subdivideSurface(
    props: IAutoMovieSubdivideSurface.IProps,
  ): IAutoMovieSubdivisionSurface {
    if (props.levels < 1 || props.levels > MAX_LEVELS)
      throw new Error(
        `subdivision levels must be an integer from 1 to ${MAX_LEVELS}`,
      );
    let level: IAutoMovieSubdivisionLevel = admitSubdivisionCage(props.cage);
    for (let step: number = 0; step < props.levels; ++step)
      level = refineSubdivisionLevel(level);
    const surface: IAutoMovieSubdivisionSurface = evaluateSubdivisionLevel(
      level,
    );
    for (const field of [
      surface.positions,
      surface.limitPositions,
      surface.normals,
      surface.uvs,
    ])
      // Detects overflow of this code's own refinement, not an invalid input.
      if (field?.some(AutoMovieEngineMath.overflowsBinary64))
        throw new Error("Subdivision surface arithmetic must remain finite");
    return surface;
  }

  /**
   * Original ordinals of the triangles whose corners repeat a vertex on the
   * topology weld grid.
   *
   * Two corners repeat when their positions round to the same cell of the
   * engine's shared nanometre grid, `AutoMovieEngineMeshWeldGrid`, even if they
   * are different index entries, so a seam pole or a collapsed fan counts. The
   * portrait Float32 gate uses these ordinals to tell an existing seam or pole
   * from a face newly collapsed by single precision, the physical partition
   * matcher requires a repartitioned mesh to keep the same population, and the
   * human local frame skips them when it checks face directions. Only the
   * triangle population is answered, without the edge incidence or signed
   * volume of a complete topology report. Positions are local metres; neither
   * the mesh nor its connectivity is changed.
   *
   * @param mesh Mesh to inspect.
   * @returns Ascending ordinals of degenerate triangles.
   * @throws Error when the index run is malformed.
   */
  export function weldedDegenerateTriangles(mesh: IAutoMovieMesh): number[] {
    const indices: number[] = triangleIndicesOf(mesh, "mesh topology");
    const { vertices }: IAutoMovieWeldMeshVertices.IResult =
      AutoMovieEngineMath.weldMeshVertices(mesh.positions);
    const degenerate: number[] = [];
    for (let at: number = 0; at < indices.length; at += 3) {
      const a: number = vertices[indices[at]!]!;
      const b: number = vertices[indices[at + 1]!]!;
      const c: number = vertices[indices[at + 2]!]!;
      if (a === b || b === c || c === a) degenerate.push(at / 3);
    }
    return degenerate;
  }

  /**
   * Build a boundary representation from planar convex polygonal faces.
   *
   * Extrusion, revolution and sweep each impose a shape on the result; this is
   * the general form for a solid whose faces are simply stated, such as a
   * ridged roof, a wedge or a chamfered pier, without authoring raw vertex
   * arrays. Each face owns its corners, so its flat normal stays sharp across
   * every seam. Faces are emitted in declaration order, each fanned from its
   * first corner, and the input is only read.
   *
   * Texture coordinates are local metres in a frame the face's own normal
   * decides, anchored on the mesh origin before any later mesh transform. A
   * face that is not level takes world up projected into its plane as V, so
   * paths run level and every upright face of one mesh reads the same V at
   * the same height: a wall return, a column wrap and a countertop edge
   * continue their coursing around a corner. U is the remaining in-plane axis
   * and does not continue around a corner, because continuing both axes across
   * a fold is a developed layout this kernel does not cut. A level face takes
   * world +X as U instead, so a floor and the ceiling above it mirror rather
   * than diverge. Because the frame comes from the normal and not from the
   * corner list, coplanar faces form one continuous surface however their
   * corners were typed, and the same polygon started at another corner keeps
   * its atlas.
   *
   * The face normal is taken at the first corner that is not straight, so a
   * straight corner anywhere in the list, the first included, neither collapses
   * the normal nor refuses the face. Refused, each by its own diagnostic naming
   * the face: no faces; fewer than three corners; a non-finite corner; a face
   * whose corners are all collinear; a corner off the face's plane; a reflex
   * corner; and a ring that turns around more than once, such as a pentagram,
   * whose fan would cover ground the face does not. Convexity is required
   * because the face is fanned from its first corner. Whether the result is a
   * closed shell is the caller's to declare and `inspectMeshTopology`'s to
   * measure.
   *
   * @param faces Each face's corners in metres, counter-clockwise seen from
   *   outside.
   * @returns A mesh with flat normals and metric UVs.
   */
  export function buildPolyhedron(
    faces: ReadonlyArray<readonly IAutoMovieVector3[]>,
  ): IAutoMovieMesh {
    if (faces.length === 0) throw new Error("polyhedron needs at least one face");
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    faces.forEach((corners: readonly IAutoMovieVector3[], face: number): void => {
      if (corners.length < 3)
        throw new Error(`polyhedron face[${face}] needs at least three corners`);

      const normal: IAutoMovieVector3 = faceNormal(corners, face);
      const origin: IAutoMovieVector3 = corners[0]!;
      if (
        corners.some(
          (corner: IAutoMovieVector3): boolean =>
            Math.abs(
              AutoMovieEngineVector3.dot(
                AutoMovieEngineVector3.subtract(corner, origin),
                normal,
              ),
            ) > FACE_EPSILON,
        )
      )
        throw new Error(`polyhedron face[${face}] is not planar`);
      const closing: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        corners[0]!,
        corners[corners.length - 1]!,
      );
      let incoming: IAutoMovieVector3 = closing;
      let turning: number = 0;
      for (let index: number = 0; index < corners.length; ++index) {
        const outgoing: IAutoMovieVector3 =
          index + 1 === corners.length
            ? closing
            : AutoMovieEngineVector3.subtract(
                corners[index + 1]!,
                corners[index]!,
              );
        const turn: number = AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.cross(incoming, outgoing),
          normal,
        );
        if (turn < -FACE_EPSILON)
          throw new Error(`polyhedron face[${face}] must be convex`);
        turning += Math.atan2(
          Math.max(0, turn),
          AutoMovieEngineVector3.dot(incoming, outgoing),
        );
        incoming = outgoing;
      }
      // A closed planar ring turns a whole number of times; one turn is 2 pi,
      // so anything past 3 pi winds at least twice and its fan overlaps itself.
      if (turning > 3 * Math.PI)
        throw new Error(`polyhedron face[${face}] must be convex`);
      const frame: IBuildPolyhedronFrame = surfaceUvFrame(normal);
      const base: number = positions.length / 3;
      for (const corner of corners) {
        positions.push(corner.x, corner.y, corner.z);
        normals.push(normal.x, normal.y, normal.z);
        uvs.push(
          AutoMovieEngineVector3.dot(corner, frame.u),
          AutoMovieEngineVector3.dot(corner, frame.v),
        );
      }
      for (let index: number = 1; index + 1 < corners.length; ++index)
        indices.push(base, base + index, base + index + 1);
    });
    return { positions, normals, uvs, indices, skin: null };
  }

  /**
   * Displace a subdivided surface along its normals by one height per vertex,
   * the relief that is finer than a cage can carry, such as an engraved groove
   * or a tendon's ridge.
   *
   * Each vertex moves by its height, metres, outward when positive, along its
   * limit normal, or the normalized mean of its distinct normals where a crease
   * or boundary gives it several; its limit position and its refined control
   * position move alike. Each normal then turns by the change the displacement
   * makes to the mesh's area-weighted normal there: `n + D / |D| - M / |M|`,
   * normalized, where `M` sums the area vectors of the quads that use the
   * normal before the displacement and `D` after it. This is a discrete form of
   * Blinn's (1978) perturbed normal: it adds the tilt the height's slope makes,
   * keeps the exact limit normal wherever every quad around a normal is
   * undisplaced, and agrees with the displaced shape to the mesh's resolution,
   * so relief narrower than about two faces of the subdivided mesh aliases and
   * belongs at a finer level. The orientation check is local to each normal
   * group's aggregate area; it does not certify every face orientation or
   * global absence of self-intersections. The heights usually come from a field
   * evaluated at each vertex's `locateSurfaceVertices` location, which depends
   * on no pose, so a posed surface takes the same heights.
   *
   * @param props.surface The subdivided surface, only read; the result shares
   *   its topology, UV and parameter arrays.
   * @param props.heights One height per vertex, metres, finite, positive
   *   outward.
   * @returns The displaced surface: new positions, limit positions and normals
   *   over the same topology.
   * @throws Error when the heights do not match the vertices or are not finite,
   *   or a displacement turns the quads around a normal over.
   */
  export function displaceSurface(
    props: IAutoMovieDisplaceSurface.IProps,
  ): IAutoMovieSubdivisionSurface {
    const { surface, heights }: typeof props = props;
    const vertices: number = surface.limitPositions.length / 3;
    if (heights.length !== vertices)
      throw new Error(`displacement needs ${vertices} heights, one per vertex`);
    const normalCount: number = surface.normals.length / 3;
    // each vertex's direction: the sum of its distinct normals, normalized
    const counted: Int32Array = new Int32Array(normalCount).fill(-1);
    const direction: Float64Array = new Float64Array(3 * vertices);
    for (let c: number = 0; c < surface.faces.length; ++c) {
      const v: number = surface.faces[c]!;
      const n: number = surface.normalFaces[c]!;
      if (counted[n] === v) continue;
      counted[n] = v;
      for (let a: number = 0; a < 3; ++a)
        direction[3 * v + a]! += surface.normals[3 * n + a]!;
    }
    const limitPositions: number[] = surface.limitPositions.slice();
    const positions: number[] = surface.positions.slice();
    for (let v: number = 0; v < vertices; ++v) {
      const h: number = heights[v]!;
      if (h === 0) continue;
      const x: number = direction[3 * v]!;
      const y: number = direction[3 * v + 1]!;
      const z: number = direction[3 * v + 2]!;
      const scale: number = h / Math.hypot(x, y, z);
      for (let a: number = 0; a < 3; ++a) {
        const step: number = direction[3 * v + a]! * scale;
        limitPositions[3 * v + a]! += step;
        positions[3 * v + a]! += step;
      }
    }
    // area vectors of the quads around each normal, before and after
    const before: Float64Array = new Float64Array(3 * normalCount);
    const after: Float64Array = new Float64Array(3 * normalCount);
    const initial: Float64Array = new Float64Array(3);
    const displaced: Float64Array = new Float64Array(3);
    function area(
      points: readonly number[],
      p0: number,
      p1: number,
      p2: number,
      p3: number,
      out: Float64Array,
    ): void {
      const ax: number = points[p2]! - points[p0]!;
      const ay: number = points[p2 + 1]! - points[p0 + 1]!;
      const az: number = points[p2 + 2]! - points[p0 + 2]!;
      const bx: number = points[p3]! - points[p1]!;
      const by: number = points[p3 + 1]! - points[p1 + 1]!;
      const bz: number = points[p3 + 2]! - points[p1 + 2]!;
      out[0] = ay * bz - az * by;
      out[1] = az * bx - ax * bz;
      out[2] = ax * by - ay * bx;
    }
    for (let f: number = 0; f < surface.faces.length; f += 4) {
      const p0: number = 3 * surface.faces[f]!;
      const p1: number = 3 * surface.faces[f + 1]!;
      const p2: number = 3 * surface.faces[f + 2]!;
      const p3: number = 3 * surface.faces[f + 3]!;
      area(surface.limitPositions, p0, p1, p2, p3, initial);
      area(limitPositions, p0, p1, p2, p3, displaced);
      for (let k: number = 0; k < 4; ++k) {
        const n: number = 3 * surface.normalFaces[f + k]!;
        for (let axis: number = 0; axis < 3; ++axis)
          before[n + axis]! += initial[axis]!;
        for (let axis: number = 0; axis < 3; ++axis)
          after[n + axis]! += displaced[axis]!;
      }
    }
    const normals: number[] = surface.normals.slice();
    for (let n: number = 0; n < normalCount; ++n) {
      const mx: number = before[3 * n]!;
      const my: number = before[3 * n + 1]!;
      const mz: number = before[3 * n + 2]!;
      const dx: number = after[3 * n]!;
      const dy: number = after[3 * n + 1]!;
      const dz: number = after[3 * n + 2]!;
      if (mx === dx && my === dy && mz === dz) continue;
      if (mx * dx + my * dy + mz * dz <= 0)
        throw new Error(`displacement turns the surface over at normal ${n}`);
      const m: number = Math.hypot(mx, my, mz);
      const d: number = Math.hypot(dx, dy, dz);
      const x: number = surface.normals[3 * n]! + dx / d - mx / m;
      const y: number = surface.normals[3 * n + 1]! + dy / d - my / m;
      const z: number = surface.normals[3 * n + 2]! + dz / d - mz / m;
      const length: number = Math.hypot(x, y, z);
      if (length <= 0)
        throw new Error(`displacement turns the surface over at normal ${n}`);
      normals[3 * n] = x / length;
      normals[3 * n + 1] = y / length;
      normals[3 * n + 2] = z / length;
    }
    return { ...surface, positions, limitPositions, normals };
  }

  /**
   * Extrude a convex XY profile along local Z into a closed triangle mesh
   * spanning `-depth / 2` to `+depth / 2`.
   *
   * The profile must be strictly convex: every point must be a hull corner, so
   * a concave, collinear, repeated or interior point is refused, as are fewer
   * than three non-collinear points and a nonpositive depth. The corners are
   * re-ordered counter-clockwise from the hull's lowest-X corner. Coordinates
   * are metres; the input profile is only read.
   *
   * The result carries area-weighted vertex normals from `meshOf` and no
   * texture coordinates. Its side ring is one strip of shared vertices closed
   * with a modular index, so the vertex that starts the ring also ends it and
   * no single U could be both zero and the perimeter.
   * `AutoMovieEnginePlanarRegion.extrude` takes the same kind of profile, keeps
   * concave outlines and holes, and lays a metric atlas over the result; use it
   * whenever the prism carries a finish.
   *
   * @param props.profile Convex outline in local XY metres.
   * @param props.depth Positive extrusion depth along local Z, in metres.
   * @returns A closed mesh with normals and no UVs.
   */
  export function extrudeProfile(
    props: IAutoMovieExtrudeProfile.IProps,
  ): IAutoMovieMesh {
    positive(props.depth, "extrusion depth");
    const profile: IAutoMovieProfilePoint[] = profileHull(props.profile);
    const half: number = props.depth / 2;
    const positions: number[] = [];
    for (const point of profile) positions.push(point.x, point.y, half);
    for (const point of profile) positions.push(point.x, point.y, -half);
    const count: number = profile.length;
    const indices: number[] = [];
    for (let index: number = 1; index + 1 < count; ++index) {
      indices.push(0, index, index + 1);
      indices.push(count, count + index + 1, count + index);
    }
    for (let index: number = 0; index < count; ++index) {
      const next: number = (index + 1) % count;
      indices.push(index, count + index, next);
      indices.push(next, count + index, count + next);
    }
    return meshOf(positions, indices);
  }

  /**
   * Measure edge incidence and signed origin-tetrahedron volume from a mesh.
   *
   * Positions are finite metres and referenced vertices need representable weld
   * cells. Explicit physical sources retain distinct incidence at coincident
   * contacts. A lattice-collapsed face contributes its ordinal and no edges. A
   * nonempty edge set with exactly two uses per edge is watertight by
   * incidence. Volume is signed in cubic metres. An empty mesh has zero volume
   * and an empty incidence set.
   */
  export function inspectMeshTopology(
    mesh: IAutoMovieMesh,
  ): IAutoMovieMeshTopology {
    const p: number[] = mesh.positions;
    let overflowingVertices: Set<number> | undefined;
    let largest: number = 0;
    for (let i: number = 0; i < p.length; ++i) {
      const coordinate: number = p[i]!;
      // Detects overflow of this code's own weld-grid scaling, not an invalid
      // input. The refusal is deferred until the index run is admitted.
      if (
        AutoMovieEngineMath.overflowsBinary64(
          coordinate * AutoMovieEngineMeshWeldGrid,
        )
      )
        (overflowingVertices ??= new Set()).add(Math.floor(i / 3));
      largest = Math.max(largest, Math.abs(coordinate));
    }
    const {
      indices,
      corners,
      degenerate: degenerateTriangles,
      identities,
    }: weldMeshCorners.IResult = weldMeshCorners(mesh, "mesh topology");
    if (
      overflowingVertices !== undefined &&
      indices.some((index: number): boolean => overflowingVertices!.has(index))
    )
      throw new Error("mesh topology uses an unrepresentable weld cell");
    const edgeKey: (from: number, to: number) => number | string =
      AutoMovieEngineMath.createMeshEdgeKey(identities);
    const edges: Map<number | string, number> = new Map();
    for (let index: number = 0; index < indices.length; index += 3) {
      if (corners[index]! < 0) continue;
      for (let edge: number = 0; edge < 3; ++edge) {
        const from: number = corners[index + edge]!;
        const to: number = corners[index + ((edge + 1) % 3)]!;
        const name: number | string = edgeKey(
          Math.min(from, to),
          Math.max(from, to),
        );
        edges.set(name, (edges.get(name) ?? 0) + 1);
      }
    }
    let boundaryEdges: number = 0;
    let nonManifoldEdges: number = 0;
    for (const count of edges.values())
      if (count === 1) boundaryEdges += 1;
      else if (count > 2) nonManifoldEdges += 1;
    // Every intermediate of the direct sum is bounded by 6 M^3 per triangle,
    // with M the largest coordinate magnitude. When twice that total overflows,
    // this code's own sum could overflow, so the exact recomputation runs.
    const direct: boolean =
      12 * largest * largest * largest * (indices.length / 3) !== Infinity;
    let sixVolume: number = 0;
    if (direct)
      for (let index: number = 0; index < indices.length; index += 3) {
        const a: number = indices[index]! * 3;
        const b: number = indices[index + 1]! * 3;
        const c: number = indices[index + 2]! * 3;
        sixVolume +=
          p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) +
          p[a + 1]! * (p[b + 2]! * p[c]! - p[b]! * p[c + 2]!) +
          p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!);
      }
    const volume: number = direct
      ? sixVolume / 6
      : exactSignedVolume(p, indices);
    // Detects overflow of this code's own exact rounding, not an invalid input.
    if (AutoMovieEngineMath.overflowsBinary64(volume))
      throw new Error("mesh topology signed volume overflows");
    return {
      triangles: indices.length / 3,
      degenerate: degenerateTriangles.length,
      degenerateTriangles,
      boundaryEdges,
      nonManifoldEdges,
      watertight: edges.size > 0 && boundaryEdges === 0 && nonManifoldEdges === 0,
      volume,
    };
  }

  /**
   * Report the topology of each piece of a mesh: its counts, boundary loops,
   * Euler characteristic, manifoldness, orientability, stored winding and
   * genus.
   *
   * Corners are welded exactly as `inspectMeshTopology` welds them, through the
   * shared `weldMeshCorners`: on the `AutoMovieEngineMeshWeldGrid` lattice, or
   * by declared physical sources. Degenerate triangles are skipped as that
   * report skips them. The remaining triangles split into pieces connected
   * through shared edges, so a cube whose faces carry their own corners is one
   * piece while two solids touching at one corner are two. Each piece reports
   * its welded vertex, undirected edge and triangle counts, its boundary loops
   * as connected components of the edges one triangle uses, and `euler =
   * vertices - edges + faces`.
   *
   * A piece is `manifold` when every edge has one or two triangles and each
   * vertex's triangles in the piece form one fan, joined through edges at that
   * vertex. Orientability is asked of the triangles, not of their stored order:
   * a manifold piece is orientable when its triangles can be flipped so every
   * two-triangle edge is traversed oppositely, which a breadth-first
   * two-colouring decides, and it is null for a piece that is not manifold.
   * `consistentlyWound` asks whether the stored order already does so: every
   * edge shared by several triangles is traversed as often in each direction.
   * The genus, `(2 - euler - boundaryLoops) / 2` by the classification of
   * compact surfaces, is reported only for a manifold orientable piece and is
   * null otherwise.
   *
   * Pieces are ordered by their lowest triangle ordinal. A mesh without
   * non-degenerate triangles has no piece. The mesh is only read. A malformed
   * index buffer and invalid physical correspondence throw the same refusals as
   * `inspectMeshTopology`.
   *
   * @param mesh Mesh to measure.
   * @param includeBoundaryCycles Whether to return ordered source vertex
   *   indices for each rim of a consistently wound manifold piece. Read a
   *   deforming mesh's authored topology once, then use these indices to read
   *   its posed rim positions.
   * @returns One record per piece, in first-triangle order.
   */
  export function measureMeshPieces(
    mesh: IAutoMovieMesh,
    includeBoundaryCycles: boolean = false,
  ): IAutoMovieMeshPiece[] {
    const { indices, corners, identities }: weldMeshCorners.IResult =
      weldMeshCorners(mesh, "mesh topology");
    const triangles: number = indices.length / 3;
    function live(triangle: number): boolean {
      return corners[triangle * 3]! >= 0;
    }

    // Every undirected edge with the triangles that use it, in ordinal order.
    const edgeKey: (from: number, to: number) => number | string =
      AutoMovieEngineMath.createMeshEdgeKey(identities);
    const edges: Map<number | string, MeasureMeshPiecesIEdge> = new Map();
    for (let triangle: number = 0; triangle < triangles; ++triangle) {
      if (!live(triangle)) continue;
      for (let corner: number = 0; corner < 3; ++corner) {
        const from: number = corners[triangle * 3 + corner]!;
        const to: number = corners[triangle * 3 + ((corner + 1) % 3)]!;
        const low: number = Math.min(from, to);
        const high: number = Math.max(from, to);
        const key: number | string = edgeKey(low, high);
        let edge: MeasureMeshPiecesIEdge | undefined = edges.get(key);
        if (edge === undefined) {
          edge = { low, high, uses: [], forward: [] };
          edges.set(key, edge);
        }
        edge.uses.push(triangle);
        edge.forward.push(from === low);
      }
    }

    // Triangles joined through an edge are one piece. Corner slots, three per
    // triangle, joined through an edge at their vertex are one fan of it.
    const piece: UnionFind = new UnionFind(triangles);
    const fan: UnionFind = new UnionFind(triangles * 3);
    function slot(triangle: number, vertex: number): number {
      for (let corner: number = 0; corner < 3; ++corner)
        if (corners[triangle * 3 + corner] === vertex)
          return triangle * 3 + corner;
      throw new Error("A mesh piece edge must name its triangle's corners.");
    }
    for (const edge of edges.values())
      for (let use: number = 1; use < edge.uses.length; ++use) {
        const before: number = edge.uses[use - 1]!;
        const after: number = edge.uses[use]!;
        piece.join(before, after);
        fan.join(slot(before, edge.low), slot(after, edge.low));
        fan.join(slot(before, edge.high), slot(after, edge.high));
      }

    // Pieces in first-triangle order, each with its vertices numbered locally.
    const order: Map<number, number> = new Map();
    const pieces: IPieceTally[] = [];
    for (let triangle: number = 0; triangle < triangles; ++triangle) {
      if (!live(triangle)) continue;
      const root: number = piece.find(triangle);
      let at: number | undefined = order.get(root);
      if (at === undefined) {
        at = pieces.length;
        order.set(root, at);
        pieces.push({
          firstTriangle: triangle,
          triangles: [],
          vertices: new Map(),
          edges: [],
          fanless: false,
        });
      }
      const tally: IPieceTally = pieces[at]!;
      tally.triangles.push(triangle);
      for (let corner: number = 0; corner < 3; ++corner) {
        const vertex: number = corners[triangle * 3 + corner]!;
        const root: number = fan.find(triangle * 3 + corner);
        const seen: IVertexTally | undefined = tally.vertices.get(vertex);
        if (seen === undefined)
          tally.vertices.set(vertex, { local: tally.vertices.size, fan: root });
        else if (seen.fan !== root) tally.fanless = true;
      }
    }
    for (const edge of edges.values())
      pieces[order.get(piece.find(edge.uses[0]!))!]!.edges.push(edge);
    if (includeBoundaryCycles !== true) return pieces.map(summarize);
    return pieces.map((tally: IPieceTally): IAutoMovieMeshPiece => {
      const summary: IAutoMovieMeshPiece = summarize(tally);
      return {
        ...summary,
        boundaryCycles:
          summary.manifold && summary.consistentlyWound
            ? measureMeshPieceBoundaryCycles(
                tally.edges,
                (triangle: number, vertex: number): number =>
                  indices[slot(triangle, vertex)]!,
              )
            : null,
      };
    });
  }

  /**
   * Place rigid members, merge them, and report the index range each one owns.
   *
   * A group is what lets one merged draw call still say which triangles are the
   * tread and which the riser, so a finish, a budget or a quantity take-off can
   * address a member after the buffers are concatenated. Groups follow member
   * order; `start` and `count` address the merged index buffer, and an
   * unindexed member counts one index per vertex.
   *
   * Each member is placed through `transformMesh` and concatenated by
   * `mergeMeshes`, so both of their coordinate rules apply here. One member
   * without UVs costs the whole assembly its atlas, and a member placed with a
   * scale keeps coordinates that no longer measure its surface. Reuse is where
   * that bites: placing one built member at several sizes is the economy this
   * function exists for and the case that falsifies a metric atlas, so place a
   * reused atlas-bearing member by translation and rotation only and build a
   * second one where the size differs.
   *
   * Throws on a repeated part id and, naming the part, on a malformed index
   * buffer, before any member is placed. Parts are only read.
   *
   * @param parts Members in merge order.
   * @returns The merged mesh and one group per member.
   */
  export function mergeMeshParts(
    parts: readonly IAutoMovieMeshPart[],
  ): IAutoMovieMeshAssembly {
    const seen: Set<string> = new Set();
    for (const part of parts) {
      if (seen.has(part.id))
        throw new Error(`mesh part id "${part.id}" must be unique`);
      seen.add(part.id);
    }
    const placed: IAutoMovieMesh[] = parts.map(
      (part: IAutoMovieMeshPart): IAutoMovieMesh => {
        triangleIndicesOf(part.mesh, `mesh part "${part.id}"`);
        return part.transform === undefined
          ? part.mesh
          : transformMesh(part.mesh, part.transform);
      },
    );
    const groups: IAutoMovieMeshGroup[] = [];
    let start: number = 0;
    placed.forEach((mesh: IAutoMovieMesh, index: number): void => {
      const count: number = mesh.indices?.length ?? mesh.positions.length / 3;
      groups.push({ id: parts[index]!.id, start, count });
      start += count;
    });
    return { mesh: mergeMeshes(placed), groups };
  }

  /**
   * Concatenate rigid meshes into one, rebasing each member's indices in
   * declared order.
   *
   * This concatenates; it is not a boolean union, and the kernel has no solid
   * union, intersection or difference. Overlapping members come back with both
   * surfaces, including the parts now inside the other, and a contact edge
   * welded by position belongs to four triangles rather than two, which
   * `validateMeshTopology` reads as non-manifold. The region replaces a boolean
   * here: `AutoMovieEnginePlanarRegion.extrude` takes an outline and its voids
   * together, so a wall less its openings or a plate less its cut-outs is one
   * solid from one description. A subtraction along a direction the section
   * does not run in, such as a niche stopping partway into a wall, is not
   * offered at all, and `buildWall` refuses the pinched case by name.
   *
   * Normals and texture coordinates survive only when every member carries
   * them. A merged buffer is read by vertex index, so a member without
   * coordinates has no honest filler: zeros would pin its surface to one texel,
   * which reads as flat paint nothing traces back to the merge, while dropping
   * the attribute makes the loss visible at the binding. RGB multipliers and
   * relief weights have an honest identity, one: a member that lacks them
   * receives white or a full weight once any member carries them, and entirely
   * bare inputs acquire neither buffer. Explicit physical source pairs survive
   * every merge; equal pairs across members assert one point and must agree on
   * the current grid, and a member without them contributes `null` entries that
   * keep welding by position. The result owns all of its buffers and metadata.
   *
   * Every member is admitted before anything is appended: a skinned member, an
   * index buffer that is ragged or names a missing vertex, and a normal, UV,
   * colour or relief buffer not aligned to the member's vertices each throw,
   * naming the member's position in the list.
   *
   * @param meshes Rigid members in merge order, only read.
   * @returns One mesh with every member's triangles.
   */
  export function mergeMeshes(meshes: readonly IAutoMovieMesh[]): IAutoMovieMesh {
    meshes.forEach((mesh: IAutoMovieMesh, member: number): void => {
      const label: string = `mesh merge member[${member}]`;
      if (mesh.skin !== null)
        throw new Error("procedural rigid-mesh merge does not accept skinning");
      triangleIndicesOf(mesh, label);
      const count: number = mesh.positions.length / 3;
      if (mesh.normals !== null && mesh.normals.length !== count * 3)
        throw new Error(`${label} needs one normal per vertex`);
      if (mesh.uvs !== null && mesh.uvs.length !== count * 2)
        throw new Error(`${label} needs one uv pair per vertex`);
      if (mesh.colors !== undefined && mesh.colors.length !== count * 3)
        throw new Error(`${label} needs one colour per vertex`);
      if (mesh.reliefWeights !== undefined && mesh.reliefWeights.length !== count)
        throw new Error(`${label} needs one relief weight per vertex`);
    });
    const keepPhysical: boolean = meshes.some(
      (mesh: IAutoMovieMesh): boolean => mesh.physicalVertices !== undefined,
    );
    const physicalVertices: IAutoMovieMeshPhysicalVertices = {
      sources: [],
      vertices: [],
    };
    const sourceTable: Map<string, number> = new Map();
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    const keepNormals: boolean = meshes.every(
      (mesh: IAutoMovieMesh): boolean => mesh.normals !== null,
    );
    const keepUvs: boolean = meshes.every(
      (mesh: IAutoMovieMesh): boolean => mesh.uvs !== null,
    );
    const uvs: number[] = [];
    const keepColors: boolean = meshes.some(
      (mesh: IAutoMovieMesh): boolean => mesh.colors !== undefined,
    );
    const colors: number[] = [];
    const keepRelief: boolean = meshes.some(
      (mesh: IAutoMovieMesh): boolean => mesh.reliefWeights !== undefined,
    );
    const reliefWeights: number[] = [];
    for (const mesh of meshes) {
      const count: number = mesh.positions.length / 3;
      if (keepPhysical) {
        const resolved = AutoMovieEngineMath.resolveMeshPhysicalVertices(mesh);
        for (let vertex: number = 0; vertex < count; vertex++) {
          const reference: number | null =
            mesh.physicalVertices?.vertices[vertex] ?? null;
          if (reference === null) {
            physicalVertices.vertices.push(null);
            continue;
          }
          const source: IAutoMovieMeshPhysicalSource =
            mesh.physicalVertices!.sources[reference]!;
          const key: string =
            resolved.labels[resolved.vertices[vertex]!] ??
            `source:${JSON.stringify([source.domain, source.id])}`;
          let target: number | undefined = sourceTable.get(key);
          if (target === undefined) {
            target = physicalVertices.sources.length;
            sourceTable.set(key, target);
            physicalVertices.sources.push({ ...source });
          }
          physicalVertices.vertices.push(target);
        }
      }
      const base: number = positions.length / 3;
      for (const value of mesh.positions) positions.push(value);
      if (keepNormals) for (const value of mesh.normals!) normals.push(value);
      if (keepUvs) for (const value of mesh.uvs!) uvs.push(value);
      if (keepColors)
        for (let index: number = 0; index < mesh.positions.length; ++index)
          colors.push(mesh.colors === undefined ? 1 : mesh.colors[index]!);
      if (keepRelief)
        for (let index: number = 0; index < count; ++index)
          reliefWeights.push(
            mesh.reliefWeights === undefined ? 1 : mesh.reliefWeights[index]!,
          );
      if (mesh.indices === null)
        for (let index: number = 0; index < count; ++index)
          indices.push(index + base);
      else for (const index of mesh.indices) indices.push(index + base);
    }
    const result: IAutoMovieMesh = {
      positions,
      normals: keepNormals ? normals : null,
      uvs: keepUvs ? uvs : null,
      ...(keepColors ? { colors } : {}),
      ...(keepRelief ? { reliefWeights } : {}),
      indices,
      skin: null,
      ...(keepPhysical ? { physicalVertices } : {}),
    };
    if (keepPhysical) AutoMovieEngineMath.resolveMeshPhysicalVertices(result);
    return result;
  }

  /**
   * Revolve a radius/height profile around local Y into a closed surface.
   *
   * Each profile point is `x` = radius and `y` = height, in metres. Unlike
   * extrusion and sweep, the meridian is taken as authored rather than hulled,
   * so an arbitrary silhouette polyline is allowed here; only its radii must be
   * non-negative. Profile order owns the surface orientation, and every output
   * buffer is new.
   *
   * Closure follows the meridian and is the caller's to declare: a meridian
   * that starts and ends on the axis closes into a solid whose pole rings
   * collapse to zero-area triangles, and one that does not is an open tube with
   * a rim at each end. Neither is repaired.
   *
   * The surface carries a metric atlas measured the way its siblings measure
   * theirs: distance travelled around the section against distance travelled
   * along the path. Around is the arc the vertex actually sits on, `theta`
   * times its own radius, so a baluster turned to a 0.3 m radius shows 1.88 m
   * of grain around it rather than one turn of an image stretched to fit it.
   * Along is the meridian's own polyline length, which is slant distance on a
   * cone and developed height on a cylinder rather than the shortcut through
   * the axis.
   *
   * Around runs against the direction the lattice is built in, and that is the
   * whole reason it is written `2 * pi - theta` rather than `theta`. The
   * outward normal this winding produces, the meridian running up, and `theta`
   * running round form a left-handed triple, so an atlas keyed on `theta`
   * directly comes out mirrored against every other builder here: a letter
   * reads backwards, and a normal map's tangent basis is handed the wrong way,
   * which tilts the lighting rather than merely the image. Reversing the axis
   * that closes on itself costs nothing an author can name, because which way
   * round a surface of revolution is traversed carries no authored meaning,
   * while reversing the meridian instead would put `v = 0` at whichever end of
   * the profile was typed last.
   *
   * The lattice carries a duplicate ring at `theta = 2 * pi`, which is what
   * makes the seam an honest cut: one edge of the seam reads zero and the other
   * reads the full circumference at that radius, so the closing quad never
   * interpolates backwards through the atlas. Those two phases coincide only
   * when the declared texture repeat divides that circumference; the kernel
   * does not stretch a finish to hide a mismatched seam. A changing radius also
   * makes the surface non-developable in general. Scaling by radius preserves
   * local circumference scale on every parallel and therefore shears the flat
   * atlas between unequal parallels instead of pretending one global isometry
   * exists. A meridian point on the axis is a pole, and its whole ring reads
   * zero around, because a circle of no radius has no arc to travel. Its
   * collapsed triangles remain the topology this operator declares; their UVs
   * stay finite, and they are the one place the atlas has no handedness to
   * report. The duplicate seam vertices share their accumulated face normals
   * before normalization, and every duplicate of an axis pole shares that
   * pole's normal as well, so the UV cut does not introduce a lighting
   * discontinuity.
   *
   * How far that shear goes decides what finish the surface can carry. The map
   * is exactly equiareal, its Jacobian determinant one everywhere, so the whole
   * distortion is pure shear of `2 * pi - theta` times `dr / ds`. Worst
   * anisotropy over a full turn is therefore `(sqrt(k * k + 4) + k) / (sqrt(k *
   * k
   *
   * - 4. - K)`at`k = 2 * pi * |dr / ds|`: 1.0 on a cylinder, 2.0 at 6.5 degrees off
   *                 the axis, 4.0 at 13.8 degrees, 21.5 on a 45-degree cone,
   *                 and 41 where the meridian runs level, which is what a
   *                 dome's pole and a cone's tip approach. A tile that reads
   *                 square beside the seam is drawn into a ribbon a quarter
   *                 turn away, and the curve of constant `u` spirals instead of
   *                 following a meridian.
   *
   * That is the price of the metric statement rather than a defect awaiting
   * repair. Measuring true arc around forces `u` to be `theta * r` plus some
   * `c(s)`, whose derivative would have to be `-theta * dr / ds` to cancel the
   * shear, and no function of `s` alone does that at every `theta`. Choosing
   * `c(s)` only moves where the shear vanishes, which is why it sits at the
   * seam here; centring it would halve the worst case to 11.8 at a pole, still
   * far past readable. The pole is not a second fault: cut the tip off a cone
   * and the frustum that remains shears exactly as hard, so the collapsed pole
   * triangles above are a topology note rather than the cause.
   *
   * A directional finish therefore wants a meridian within a few degrees of the
   * axis, which is a drum, a shaft, a turret barrel. A sloped or domed form
   * that must carry one is authored as flat faces through
   * {@link buildPolyhedron}, whose per-face frame is isometric, or as a flat cap
   * through {@link AutoMovieEnginePlanarRegion.extrude}, and a spire built as
   * facets is how a spire is built anyway. {@link meshSweep} is not the escape
   * here that it is for the coordinate-less builders. It measures this same
   * pair, a tapered loft shears the same way, and it gives up something this
   * one keeps: the map here is exactly equiareal, while a loft's `v` is path
   * distance rather than surface distance, so a taper or a bend costs it texel
   * density on top of the angle. Where the form has to stay a true surface of
   * revolution, the finish on it stays non-directional.
   *
   * @param props.profile Meridian points from one end to the other, at least
   *   two, with finite coordinates and `x >= 0`.
   * @param props.segments Angular divisions of the full turn, a safe integer of
   *   at least 3.
   * @returns A new unskinned mesh of `(segments + 1) * profile.length` vertices
   *   and `2 * segments * (profile.length - 1)` triangles, with smooth normals
   *   and the metric atlas above.
   * @throws Error when the profile has fewer than two points, a radius is
   *   negative, or `segments` is not a safe integer of at least 3.
   */
  export function revolveProfile(
    props: IAutoMovieRevolveProfile.IProps,
  ): IAutoMovieMesh {
    if (props.profile.length < 2)
      throw new Error("revolve profile needs at least two points");
    countAtLeast(props.segments, 3, "revolve segments");
    props.profile.forEach(
      (point: IAutoMovieProfilePoint, index: number): void => {
        if (point.x < 0)
          throw new Error(`revolve profile[${index}] radius must be >= 0`);
      },
    );
    const meridian: number[] = [0];
    for (let index: number = 1; index < props.profile.length; ++index)
      meridian.push(
        meridian[index - 1]! +
          Math.hypot(
            props.profile[index]!.x - props.profile[index - 1]!.x,
            props.profile[index]!.y - props.profile[index - 1]!.y,
          ),
      );
    const positions: number[] = [];
    const uvs: number[] = [];
    for (let segment: number = 0; segment <= props.segments; ++segment) {
      const angle: number = (segment / props.segments) * Math.PI * 2;
      const cosine: number = Math.cos(angle);
      const sine: number = Math.sin(angle);
      const chartAngle: number = Math.PI * 2 - angle;
      props.profile.forEach(
        (point: IAutoMovieProfilePoint, index: number): void => {
          positions.push(point.x * cosine, point.y, point.x * sine);
          uvs.push(chartAngle * point.x, meridian[index]!);
        },
      );
    }
    const count: number = props.profile.length;
    const indices: number[] = [];
    for (let segment: number = 0; segment < props.segments; ++segment)
      for (let point: number = 0; point + 1 < count; ++point) {
        const current: number = segment * count + point;
        const next: number = current + count;
        indices.push(current, current + 1, next);
        indices.push(current + 1, next + 1, next);
      }
    const normalGroups: number[][] = props.profile.map(
      (point: IAutoMovieProfilePoint, index: number): number[] =>
        point.x === 0
          ? Array.from(
              { length: props.segments + 1 },
              (_: unknown, segment: number): number => segment * count + index,
            )
          : [index, props.segments * count + index],
    );
    return meshOf(positions, indices, uvs, normalGroups);
  }

  /**
   * Admit a polygon cage as a copied subdivision level zero.
   *
   * Positions are complete finite XYZ triples in metres. Every polygon has at
   * least three distinct safe integer vertex ordinals and belongs to a
   * consistent manifold fan. Creases join existing edges with finite sharpness
   * from 0 through 10. Optional UV pairs are finite and provide one valid UV
   * ordinal per face corner.
   *
   * Quad corners use their unit-square parameters. Other polygons keep one
   * sub-face address per corner at (0, 0) for the first refinement.
   *
   * @param cage The original control polygons and optional crease and UV data.
   * @returns The level-zero positions, topology, UVs and parameter arrays.
   * @throws Error for malformed storage, geometry, ordinals or topology.
   */
  export function admitSubdivisionCage(
    cage: IAutoMovieSubdivisionCage,
  ): IAutoMovieSubdivisionLevel {
    const positions: number[] = cage.positions.slice();
    if (positions.length === 0 || positions.length % 3 !== 0)
      throw new Error(
        "subdivision cage positions must hold x, y, z for at least one vertex",
      );
    const vertexCount: number = positions.length / 3;
    if (cage.faces.length === 0)
      throw new Error("subdivision cage needs at least one face");
    const faceOffsets: number[] = [0];
    const faceVertices: number[] = [];
    for (const [f, face] of cage.faces.entries()) {
      if (face.length < 3)
        throw new Error(
          `subdivision cage face ${f} needs at least three corners`,
        );
      for (const [k, v] of face.entries()) {
        if (v < 0 || v >= vertexCount)
          throw new Error(
            `subdivision cage face ${f} corner ${k} must index a cage vertex`,
          );
        if (face.indexOf(v) !== k)
          throw new Error(`subdivision cage face ${f} repeats vertex ${v}`);
        faceVertices.push(v);
      }
      faceOffsets.push(faceVertices.length);
    }

    function key(a: number, b: number): number {
      return Math.min(a, b) * vertexCount + Math.max(a, b);
    }
    const sharpness: Map<number, number> = new Map<number, number>();
    for (const [i, crease] of (cage.creases ?? []).entries()) {
      if (
        crease.from < 0 ||
        crease.from >= vertexCount ||
        crease.to < 0 ||
        crease.to >= vertexCount ||
        crease.from === crease.to
      )
        throw new Error(
          `subdivision cage crease ${i} must join two cage vertices`,
        );
      if (crease.sharpness < 0 || crease.sharpness > 10)
        throw new Error(
          `subdivision cage crease ${i} sharpness must be from 0 to 10`,
        );
      const edge: number = key(crease.from, crease.to);
      if (sharpness.has(edge))
        throw new Error(
          `subdivision cage crease ${i} repeats edge ${crease.from}-${crease.to}`,
        );
      sharpness.set(edge, crease.sharpness);
    }
    const topology: IAutoMovieSubdivisionTopology = buildSubdivisionTopology(
      vertexCount,
      faceOffsets,
      faceVertices,
      (a: number, b: number): number => sharpness.get(key(a, b)) ?? 0,
    );
    const edges: Set<number> = new Set<number>();
    for (let e: number = 0; e < topology.edgeSharpness.length; ++e)
      edges.add(
        key(topology.edgeVertices[e * 2]!, topology.edgeVertices[e * 2 + 1]!),
      );
    (cage.creases ?? []).forEach(
      (crease: IAutoMovieSubdivisionCrease, i: number): void => {
        if (!edges.has(key(crease.from, crease.to)))
          throw new Error(
            `subdivision cage crease ${i} names no cage edge ${crease.from}-${crease.to}`,
          );
      },
    );

    const parameterFaces: number[] = [];
    const parameterCorners: number[] = [];
    const parameterU: number[] = [];
    const parameterV: number[] = [];
    cage.faces.forEach((face: readonly number[], f: number): void => {
      face.forEach((_v: number, k: number): void => {
        parameterFaces.push(f);
        parameterCorners.push(face.length === 4 ? -1 : k);
        parameterU.push(face.length === 4 ? [0, 1, 1, 0][k]! : 0);
        parameterV.push(face.length === 4 ? [0, 0, 1, 1][k]! : 0);
      });
    });
    return {
      topology,
      positions,
      ...admitUvs(cage, faceVertices),
      cage: true,
      parameterFaces,
      parameterCorners,
      parameterU,
      parameterV,
    };
  }

  /**
   * Build the convex hull of a point set as one closed outward mesh.
   *
   * The hull's faces are the supporting planes `physicalHullFaces` finds, each
   * with its loop counter-clockwise seen from outside, and `buildPolyhedron`
   * fans each loop from its first corner with a flat normal and metric UVs.
   * Archetype convex cells and the form expectation check's hull mutant are
   * both this mesh. Points within the hull's coplanarity tolerance of a face
   * lie on it, so a flat ring of many points makes one face. The points are
   * read, and `physicalHullFaces` remembers the hull of this very array, so the
   * array must not change after this call.
   *
   * @param points Points in metres, spanning positive volume.
   * @returns The hull as a closed mesh, in the points' frame.
   * @throws {Error} When the points span no volume: fewer than four points, or
   *   all of them in one plane.
   */
  export function buildConvexHull(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieMesh {
    const hull: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieEnginePhysicalHullFaces.build(points);
    if (hull.faces.length === 0)
      throw new Error("A convex hull needs points spanning positive volume.");
    return buildPolyhedron(
      hull.faces.map(
        (face: IAutoMoviePhysicalHullFaces.IFace): readonly IAutoMovieVector3[] =>
          face.loop,
      ),
    );
  }

  /**
   * Build a rectangular wall in local XY, depth along Z, with rectangular door
   * and window openings cut through it.
   *
   * The wall is partitioned at every opening edge, the cells an opening covers
   * are dropped, and each standing cell emits only the faces no standing
   * neighbour hides. Openings are therefore real holes in beauty, depth, normal
   * and mask passes rather than metadata over an uncut wall, and the standing
   * wall is a closed 2-manifold: a union of one box per cell would leave an
   * interior face between every adjacent pair, an edge shared by four triangles
   * that `validateMeshTopology`, and so `validateModel`, refuses, plus
   * triangles no camera reaches that a budget still counts.
   *
   * Every cell corner is a lattice coordinate minus one half-extent, so the
   * face two adjacent cells share reads the same pair of doubles from both
   * sides and welds exactly. The result is centred on the wall and spans
   * `-depth / 2` to `+depth / 2`; it carries flat per-face normals and no
   * texture coordinates, because which cell a point belongs to depends on the
   * opening list, and an atlas laid on that lattice would shift whenever an
   * opening moves. `AutoMovieEnginePlanarRegion.extrude`, with the panel as its
   * outer ring and the openings as holes, is the atlas-bearing form that also
   * cuts arbitrary outlines.
   *
   * All openings are admitted before the lattice is built, so a refusal never
   * leaves a partial mesh. Refused: a nonpositive wall size; an opening with a
   * repeated id, a non-finite origin, a nonpositive size, or a rectangle
   * outside the wall; two overlapping openings; openings meeting only at a
   * corner, which would pinch the wall to a line that needs a general boolean
   * this kernel does not have; and openings that remove the whole wall. Opening
   * records are only read.
   *
   * @param props.width Wall width along X in metres.
   * @param props.height Wall height along Y in metres.
   * @param props.depth Wall thickness along Z in metres.
   * @param props.openings Rectangles to cut, in wall-local metres from the
   *   bottom-left corner.
   * @returns A closed mesh with flat normals and no UVs.
   */
  export function buildWall(props: IAutoMovieBuildWall.IProps): IAutoMovieMesh {
    positive(props.width, "wall width");
    positive(props.height, "wall height");
    positive(props.depth, "wall depth");
    const ids: Set<string> = new Set();
    const openings: IWallOpeningBounds[] = props.openings.map(
      (opening: IAutoMovieWallOpening, index: number): IWallOpeningBounds => {
        if (ids.has(opening.id))
          throw new Error(`wall opening id "${opening.id}" must be unique`);
        ids.add(opening.id);
        positive(opening.width, `wall opening[${index}] width`);
        positive(opening.height, `wall opening[${index}] height`);
        const maxX: number = opening.x + opening.width;
        const maxY: number = opening.y + opening.height;
        if (
          opening.x < 0 ||
          opening.y < 0 ||
          maxX > props.width ||
          maxY > props.height
        )
          throw new Error(
            `wall opening "${opening.id}" must stay inside the wall`,
          );
        return { id: opening.id, x: opening.x, y: opening.y, maxX, maxY };
      },
    );
    for (let left: number = 0; left < openings.length; ++left)
      for (let right: number = left + 1; right < openings.length; ++right)
        if (buildWallOverlaps(openings[left]!, openings[right]!))
          throw new Error(
            `wall openings "${openings[left]!.id}" and "${openings[right]!.id}" overlap`,
          );

    const xs: number[] = sortedCuts(
      props.width,
      openings.flatMap(({ x, maxX }): number[] => [x, maxX]),
    );
    const ys: number[] = sortedCuts(
      props.height,
      openings.flatMap(({ y, maxY }): number[] => [y, maxY]),
    );
    const columns: number = xs.length - 1;
    const rows: number = ys.length - 1;
    const centerYs: number[] = Array.from(
      { length: rows },
      (_, y): number => (ys[y]! + ys[y + 1]!) / 2,
    );
    const standing: boolean[] = [];
    for (let x: number = 0; x < columns; ++x) {
      const centerX: number = (xs[x]! + xs[x + 1]!) / 2;
      for (let y: number = 0; y < rows; ++y) {
        const centerY: number = centerYs[y]!;
        standing.push(
          openings.every(
            (opening: IWallOpeningBounds): boolean =>
              centerX <= opening.x ||
              centerX >= opening.maxX ||
              centerY <= opening.y ||
              centerY >= opening.maxY,
          ),
        );
      }
    }
    function stands(x: number, y: number): boolean {
      return (
        x >= 0 && y >= 0 && x < columns && y < rows && standing[x * rows + y]!
      );
    }
    if (standing.some((cell: boolean): boolean => cell) === false)
      throw new Error("wall openings remove the entire wall");
    for (let x: number = 1; x < columns; ++x)
      for (let y: number = 1; y < rows; ++y) {
        const lowerLeft: boolean = stands(x - 1, y - 1);
        const lowerRight: boolean = stands(x, y - 1);
        const upperLeft: boolean = stands(x - 1, y);
        const upperRight: boolean = stands(x, y);
        if (
          (lowerLeft && upperRight && !lowerRight && !upperLeft) ||
          (lowerRight && upperLeft && !lowerLeft && !upperRight)
        )
          throw new Error(
            `wall openings meet at (${xs[x]!}, ${ys[y]!}) and pinch the wall to a line`,
          );
      }

    const halfWidth: number = props.width / 2;
    const halfHeight: number = props.height / 2;
    const halfDepth: number = props.depth / 2;
    const target: IAutoMovieTessellation = {
      positions: [],
      normals: [],
      indices: [],
    };
    for (let x: number = 0; x < columns; ++x)
      for (let y: number = 0; y < rows; ++y) {
        if (stands(x, y) === false) continue;
        const min: readonly [number, number, number] = [
          xs[x]! - halfWidth,
          ys[y]! - halfHeight,
          -halfDepth,
        ];
        const max: readonly [number, number, number] = [
          xs[x + 1]! - halfWidth,
          ys[y + 1]! - halfHeight,
          halfDepth,
        ];
        for (const [axis, outward, alongX, alongY] of WALL_CELL_SIDES)
          if (stands(x + alongX, y + alongY) === false)
            pushCellFace(target, min, max, axis, outward);
        pushCellFace(target, min, max, 2, 1);
        pushCellFace(target, min, max, 2, -1);
      }
    return {
      positions: target.positions,
      normals: target.normals,
      uvs: null,
      indices: target.indices,
      skin: null,
    };
  }

  /**
   * Build oriented edge and vertex-fan tables for admitted polygon rows.
   *
   * Face offsets include the final corner count. Within each row use distinct
   * valid vertex indices. Edges follow first occurrence in face and corner
   * order. The fan follows the opposite corner across each entering edge.
   * Boundary edges have sharpness 10, and the interior callback measures each
   * remaining edge once. Inconsistent edge winding, excess incident faces,
   * isolated vertices and disconnected vertex fans raise errors. The result
   * borrows the input row arrays.
   */
  export function buildSubdivisionTopology(
    vertexCount: number,
    faceOffsets: number[],
    faceVertices: number[],
    sharpnessOf: (a: number, b: number) => number,
  ): IAutoMovieSubdivisionTopology {
    const faceCount: number = faceOffsets.length - 1;
    const cornerCount: number = faceVertices.length;
    const cornerFaces: number[] = new Array<number>(cornerCount);
    for (let face: number = 0; face < faceCount; ++face)
      for (let c: number = faceOffsets[face]!; c < faceOffsets[face + 1]!; ++c)
        cornerFaces[c] = face;
    function next(c: number): number {
      return c + 1 < faceOffsets[cornerFaces[c]! + 1]!
        ? c + 1
        : faceOffsets[cornerFaces[c]!]!;
    }
    function previous(c: number): number {
      return c > faceOffsets[cornerFaces[c]!]!
        ? c - 1
        : faceOffsets[cornerFaces[c]! + 1]! - 1;
    }

    const edgeOf: Map<number, number> = new Map<number, number>();
    const cornerEdges: number[] = new Array<number>(cornerCount);
    const edgeVertices: number[] = [];
    const edgeCorners: number[] = [];
    for (let c: number = 0; c < cornerCount; ++c) {
      const a: number = faceVertices[c]!;
      const b: number = faceVertices[next(c)]!;
      const key: number = Math.min(a, b) * vertexCount + Math.max(a, b);
      const found: number | undefined = edgeOf.get(key);
      if (found === undefined) {
        edgeOf.set(key, edgeVertices.length / 2);
        cornerEdges[c] = edgeVertices.length / 2;
        edgeVertices.push(a, b);
        edgeCorners.push(c, -1);
        continue;
      }
      const first: number = cornerFaces[edgeCorners[found * 2]!]!;
      if (edgeCorners[found * 2 + 1] !== -1)
        throw new Error(
          `subdivision cage edge ${a}-${b} belongs to more than two faces`,
        );
      if (edgeVertices[found * 2] === a)
        throw new Error(
          `subdivision cage faces ${first} and ${cornerFaces[c]} traverse edge ${a}-${b} in the same direction`,
        );
      edgeCorners[found * 2 + 1] = c;
      cornerEdges[c] = found;
    }
    const edgeCount: number = edgeVertices.length / 2;
    const edgeSharpness: number[] = new Array<number>(edgeCount);
    for (let e: number = 0; e < edgeCount; ++e)
      edgeSharpness[e] =
        edgeCorners[e * 2 + 1] === -1
          ? 10
          : sharpnessOf(edgeVertices[e * 2]!, edgeVertices[e * 2 + 1]!);

    const vertexStarts: number[] = new Array<number>(vertexCount + 1).fill(0);
    for (let c: number = 0; c < cornerCount; ++c)
      ++vertexStarts[faceVertices[c]! + 1]!;
    for (let v: number = 0; v < vertexCount; ++v) {
      if (vertexStarts[v + 1] === 0)
        throw new Error(`subdivision cage vertex ${v} belongs to no face`);
      vertexStarts[v + 1]! += vertexStarts[v]!;
    }
    const vertexCorners: number[] = new Array<number>(cornerCount);
    const filled: number[] = vertexStarts.slice(0, vertexCount);
    for (let c: number = 0; c < cornerCount; ++c)
      vertexCorners[filled[faceVertices[c]!]!++] = c;

    const fanEdgeOffsets: number[] = [0];
    const fanEdges: number[] = [];
    const fanCornerOffsets: number[] = [0];
    const fanCorners: number[] = [];
    for (let v: number = 0; v < vertexCount; ++v) {
      let start: number = vertexCorners[vertexStarts[v]!]!;
      let boundaries: number = 0;
      for (let at: number = vertexStarts[v]!; at < vertexStarts[v + 1]!; ++at) {
        const c: number = vertexCorners[at]!;
        if (edgeCorners[cornerEdges[c]! * 2 + 1] === -1) {
          if (boundaries++ === 0) start = c;
        }
      }
      const total: number = vertexStarts[v + 1]! - vertexStarts[v]!;
      let visited: number = 0;
      let corner: number = start;
      while (true) {
        if (visited === total || boundaries > 1)
          throw new Error(
            `subdivision cage vertex ${v} joins more than one fan of faces`,
          );
        fanCorners.push(corner);
        fanEdges.push(cornerEdges[corner]!);
        ++visited;
        const before: number = previous(corner);
        const entering: number = cornerEdges[before]!;
        const opposite: number =
          edgeCorners[entering * 2] === before
            ? edgeCorners[entering * 2 + 1]!
            : edgeCorners[entering * 2]!;
        if (opposite === -1) {
          if (boundaries === 0)
            throw new Error(
              `subdivision cage vertex ${v} joins more than one fan of faces`,
            );
          fanEdges.push(entering);
          break;
        }
        if (opposite === start) break;
        corner = opposite;
      }
      if (visited !== total)
        throw new Error(
          `subdivision cage vertex ${v} joins more than one fan of faces`,
        );
      fanEdgeOffsets.push(fanEdges.length);
      fanCornerOffsets.push(fanCorners.length);
    }
    return {
      vertexCount,
      faceOffsets,
      faceVertices,
      cornerFaces,
      cornerEdges,
      edgeVertices,
      edgeCorners,
      edgeSharpness,
      fanEdgeOffsets,
      fanEdges,
      fanCornerOffsets,
      fanCorners,
    };
  }

  /**
   * Check a form against the expectation written before measuring it, and run
   * the same shape expectation against the form's box and hull, which it must
   * reject.
   *
   * Every part is realized and placed in the model frame as
   * `measureModelContacts` places it, and the placed parts are merged into one
   * mesh by concatenation. Each given field is then measured: `size` from the
   * merged positions' axis-aligned extents, `pieces` and `genera` from
   * `measureMeshPieces`, `solid` and `empty` from `createMeshWindingQuery`, and
   * `pairs` from `measureModelContacts` with the expectation's `contact`. Each
   * failure becomes one finding naming its field, its subject and the measured
   * value against the expected one.
   *
   * The shape fields, every field but `pairs` and `contact`, also run on two
   * one-part mutants built from every placed vertex: the 12-triangle
   * axis-aligned box and the convex hull from `buildConvexHull`. Their failures
   * are findings with subject `box` or `hull`. A mutant that fails no given
   * shape field and is not listed in `matches` is `loose`: the expectation
   * cannot tell it from the form, so it says too little. An expectation with no
   * shape field therefore reports both mutants loose, and the mutants are not
   * built. The form passes when no finding names the form and `loose` is
   * empty.
   *
   * The model is only read. Throws when `pairs` is given without `contact`,
   * when a pair names a part the model lacks or one part twice, when a shape
   * field needs the hull of placed vertices that span no volume, and passes on
   * the refusals of the realization, placement, winding query and contact
   * report.
   *
   * @param model A built model, whatever composed it.
   * @param expectation What the form must be.
   * @returns The findings and the loose mutants.
   */
  export function checkFormExpectation(
    model: IAutoMovieModel,
    expectation: IAutoMovieFormExpectation,
  ): IAutoMovieFormCheck {
    if (expectation.pairs !== undefined && expectation.contact === undefined)
      throw new Error("A form expectation with pairs needs a contact distance.");
    const ids: Set<string> = new Set(
      model.parts.map((part: IAutoMovieModelPart): string => part.id),
    );
    for (const pair of expectation.pairs ?? []) {
      for (const id of [pair.part, pair.other])
        if (!ids.has(id))
          throw new Error(`A form expectation pair names no part "${id}".`);
      if (pair.part === pair.other)
        throw new Error(`A form expectation pair names "${pair.part}" twice.`);
    }

    const form: IAutoMovieMesh = merged(model);
    const findings: IAutoMovieFormCheck.IFinding[] = checkFormExpectationShape(
      "form",
      form,
      expectation,
    );
    if (expectation.pairs !== undefined)
      findings.push(...pairs(model, expectation.pairs, expectation.contact!));

    const loose: IAutoMovieFormExpectation.Mutant[] = [];
    const shaped: boolean = SHAPE_FIELDS.some(
      (field: keyof IAutoMovieFormExpectation): boolean =>
        expectation[field] !== undefined,
    );
    const points: IAutoMovieVector3[] = shaped ? pointsOf(form) : [];
    for (const mutant of MUTANTS) {
      const own: IAutoMovieFormCheck.IFinding[] = shaped
        ? checkFormExpectationShape(
            mutant,
            mutant === "box" ? boxOf(points) : buildConvexHull(points),
            expectation,
          )
        : [];
      findings.push(...own);
      if (own.length === 0 && !(expectation.matches ?? []).includes(mutant))
        loose.push(mutant);
    }
    return { findings, loose };
  }

  /**
   * Refuse a discrete sampling count that is not a safe integer of at least
   * `least`, such as the segment count of a revolved profile.
   *
   * `label` names the count in the thrown message, which reads `<label> must be
   * a safe integer >= <least>`. The check runs before the builder allocates any
   * buffer sized by the count.
   *
   * @param value Count the author supplied.
   * @param least Smallest count the operation can build from.
   * @param label Name of the count in the diagnostic.
   */
  export function countAtLeast(
    value: number,
    least: number,
    label: string,
  ): void {
    if (value < least)
      throw new Error(`${label} must be a safe integer >= ${least}`);
  }

  /**
   * Snapshot a triangle surface for generalized winding queries in metres.
   *
   * Supply three finite XYZ coordinates as a point in the same frame as the
   * mesh. Unrepresentable winding arithmetic raises an error. The winding value
   * is the signed sum of triangle solid angles divided by 4π. The surface flag
   * includes triangle edges and corners within the plane-test tolerance of 1e−9
   * times the triangle's doubled area. Inside requires a point off the surface
   * and absolute winding at least one half. This classification also applies to
   * open patches or multiple shells and keeps the sign of reversed winding.
   */
  export function createMeshWindingQuery(
    mesh: IAutoMovieMesh,
  ): (point: readonly number[]) => IAutoMovieMeshWinding {
    const indices: number[] = triangleIndicesOf(mesh, "Mesh winding queries");
    if (indices.length === 0)
      throw new Error("Mesh winding queries need at least one triangle.");

    // Each kept triangle stores its corners, normal and plane slack in one row.
    const p: number[] = mesh.positions;
    const kept: number[] = [];
    for (let at: number = 0; at < indices.length; at += 3) {
      const a: number = indices[at]! * 3;
      const b: number = indices[at + 1]! * 3;
      const c: number = indices[at + 2]! * 3;
      const abx: number = p[b]! - p[a]!;
      const aby: number = p[b + 1]! - p[a + 1]!;
      const abz: number = p[b + 2]! - p[a + 2]!;
      const acx: number = p[c]! - p[a]!;
      const acy: number = p[c + 1]! - p[a + 1]!;
      const acz: number = p[c + 2]! - p[a + 2]!;
      const nx: number = aby * acz - abz * acy;
      const ny: number = abz * acx - abx * acz;
      const nz: number = abx * acy - aby * acx;
      if (Math.hypot(nx, ny, nz) <= PLANE_NORMAL_EPSILON) continue;
      kept.push(p[a]!, p[a + 1]!, p[a + 2]!);
      kept.push(p[b]!, p[b + 1]!, p[b + 2]!);
      kept.push(p[c]!, p[c + 1]!, p[c + 2]!);
      kept.push(nx, ny, nz);
      kept.push(SURFACE_EPSILON * Math.sqrt(nx * nx + ny * ny + nz * nz));
    }
    const triangles: Float64Array = Float64Array.from(kept);

    return (point: readonly number[]): IAutoMovieMeshWinding => {
      if (point.length !== 3)
        throw new Error("Mesh winding queries require XYZ coordinates.");
      const px: number = point[0]!;
      const py: number = point[1]!;
      const pz: number = point[2]!;
      let surface: boolean = false;
      let angles: number = 0;
      for (let at: number = 0; at < triangles.length; at += STRIDE) {
        const ux: number = triangles[at]! - px;
        const uy: number = triangles[at + 1]! - py;
        const uz: number = triangles[at + 2]! - pz;
        const vx: number = triangles[at + 3]! - px;
        const vy: number = triangles[at + 4]! - py;
        const vz: number = triangles[at + 5]! - pz;
        const wx: number = triangles[at + 6]! - px;
        const wy: number = triangles[at + 7]! - py;
        const wz: number = triangles[at + 8]! - pz;
        if (
          !surface &&
          onTriangle(
            ux,
            uy,
            uz,
            vx,
            vy,
            vz,
            wx,
            wy,
            wz,
            triangles[at + 9]!,
            triangles[at + 10]!,
            triangles[at + 11]!,
            triangles[at + 12]!,
          )
        )
          surface = true;

        // Van Oosterom and Strackee: tan(omega / 2) = [u v w] / (|u||v||w| +
        // (u.v)|w| + (u.w)|v| + (v.w)|u|), with u, v, w the corners seen from
        // the point; atan2 keeps the half-angle's quadrant.
        const lu: number = Math.sqrt(ux * ux + uy * uy + uz * uz);
        const lv: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
        const lw: number = Math.sqrt(wx * wx + wy * wy + wz * wz);
        const triple: number =
          ux * (vy * wz - vz * wy) +
          uy * (vz * wx - vx * wz) +
          uz * (vx * wy - vy * wx);
        const denominator: number =
          lu * lv * lw +
          (ux * vx + uy * vy + uz * vz) * lw +
          (ux * wx + uy * wy + uz * wz) * lv +
          (vx * wx + vy * wy + vz * wz) * lu;
        angles += 2 * Math.atan2(triple, denominator);
      }
      // Each half-angle lies in [-pi, pi], so the sum itself cannot overflow.
      const winding: number = angles / (4 * Math.PI);
      return {
        winding,
        surface,
        inside: !surface && Math.abs(winding) >= 0.5,
      };
    };
  }

  /**
   * The sharpness an edge's two halves carry after one refinement step.
   *
   * DeRose, Kass and Truong (1998) lower a semi-sharp edge's sharpness by one
   * per step, never below zero, so sharpness `s` keeps the sharp rules for `s`
   * steps; the infinitely sharp value 10 never decays.
   *
   * @param sharpness Parent sharpness from 0 to 10.
   * @returns Child sharpness from 0 to 10.
   */
  export function decaySubdivisionSharpness(sharpness: number): number {
    return sharpness >= 10 ? 10 : Math.max(0, sharpness - 1);
  }

  /**
   * Create four new, empty attribute buffers for a flat-shaded procedural
   * builder to append to.
   *
   * Each call returns arrays no other caller holds, so two builders running in
   * one call stack never write into each other's mesh. The builder returns the
   * filled target as its mesh, handing the arrays over without a copy.
   *
   * @returns Empty positions, normals, UVs and indices.
   */
  export function emptyMeshTarget(): IAutoMovieMeshTarget {
    return {
      positions: [],
      normals: [],
      uvs: [],
      indices: [],
    };
  }

  /**
   * Evaluate the limit position and face-varying limit normals of every vertex
   * of a level.
   *
   * A vertex's limit is the limit of its child, so the level's points are
   * refined once without building the next level's connectivity, and each
   * vertex reads its child's quad one-ring from them: its vertex point, the
   * edge points of its fan edges and the face points of its fan faces. That
   * ring is all quads even when the level has other polygons. While any ring
   * edge keeps a semi-sharp sharpness between 0 and 10, the ring is refined on
   * its own, so a crease that outlasts the requested level still rounds off in
   * the limit exactly as further refinement would; at most ten such steps are
   * needed. `limitSubdivisionRing` then applies the limit masks.
   *
   * Normals are numbered vertex by vertex, sector by sector in fan order, and
   * each corner names the normal of the sector its face belongs to.
   *
   * @param level The final level.
   * @returns Packed limit positions, packed unit normals, and each corner's
   *   normal index.
   */
  export function limitSubdivisionLevel(
    level: IAutoMovieSubdivisionLevel,
  ): IAutoMovieLimitSubdivisionLevel.IResult {
    const topology: IAutoMovieSubdivisionTopology = level.topology;
    const vertexCount: number = topology.vertexCount;
    const faceBase: number = vertexCount + topology.edgeSharpness.length;
    const points: number[] = refineSubdivisionPoints(
      topology,
      level.positions,
    ).points;
    function point(index: number): number[] {
      return points.slice(index * 3, index * 3 + 3);
    }
    const positions: number[] = new Array<number>(vertexCount * 3);
    const normals: number[] = [];
    const cornerNormals: number[] = new Array<number>(
      topology.faceVertices.length,
    );
    const eigenbases: Map<string, ISubdivisionRingEigenbasisReader> = new Map();
    function basisOf(
      ring: IAutoMovieSubdivisionRing,
    ): IAutoMovieSubdivisionRingEigenbasis.IResult {
      const faces: number = ring.diagonals.length / 3;
      const key: string = `${faces}:${ring.sharpness.join(",")}`;
      let basis: ISubdivisionRingEigenbasisReader | undefined =
        eigenbases.get(key);
      if (basis === undefined) {
        basis = prepareSubdivisionRingEigenbasis(ring.sharpness, faces);
        eigenbases.set(key, basis);
      }
      return basis(ring);
    }
    for (let v: number = 0; v < vertexCount; ++v) {
      const edges: number[] = topology.fanEdges.slice(
        topology.fanEdgeOffsets[v],
        topology.fanEdgeOffsets[v + 1],
      );
      const corners: number[] = topology.fanCorners.slice(
        topology.fanCornerOffsets[v],
        topology.fanCornerOffsets[v + 1],
      );
      let ring: IAutoMovieSubdivisionRing = {
        centre: point(v),
        edges: edges.flatMap((e: number): number[] => point(vertexCount + e)),
        diagonals: corners.flatMap((c: number): number[] =>
          point(faceBase + topology.cornerFaces[c]!),
        ),
        sharpness: edges.map((e: number): number =>
          decaySubdivisionSharpness(topology.edgeSharpness[e]!),
        ),
      };
      while (ring.sharpness.some((s: number): boolean => s > 0 && s < 10))
        ring = stepSubdivisionRing(ring);
      const limit: ILimitSubdivisionLevelLimit = readSubdivisionRingLimit(
        ring,
        v,
        basisOf,
      );
      for (let axis: number = 0; axis < 3; ++axis)
        positions[v * 3 + axis] = limit.position[axis]!;
      const base: number = normals.length / 3;
      for (const normal of limit.normals) normals.push(...normal);
      corners.forEach((c: number, i: number): void => {
        cornerNormals[c] = base + limit.sectors[i]!;
      });
    }
    return { positions, normals, cornerNormals };
  }

  /**
   * The limit position of a ring's vertex and one limit normal per sector of
   * faces between its infinitely sharp edges.
   *
   * Every edge must be smooth (0) or infinitely sharp (10);
   * `stepSubdivisionRing` spends any semi-sharp remainder first. A vertex with
   * no sharp edge is smooth: its limit is `(n^2 C + 4 sum E + sum D) / (n (n +
   * 5))` and its tangents are the cosine and sine masks with `A = 1 + cos(2 pi
   * / n) + cos(pi / n) sqrt(2 (9
   *
   * - Cos(2 pi / n)))`on the edges and`cos(2 pi i / n) + cos(2 pi (i + 1) / n)`on
   *   the diagonals (Halstead, Kass and DeRose 1993), giving one normal. A
   *   dart, with one sharp edge, has another subdivision matrix, so its limit
   *   and tangents come from that matrix's eigenvectors
   *   through`subdivisionRingEigenbasis`. An interior vertex of valence two has
   *   no tangent plane and is refused, as is any vanishing normal.
   *
   * With two sharp edges the vertex is on a crease, whose limit is the B-spline
   * point `(A + 4 C + B) / 6` of the crease neighbours. Each side's normal
   * crosses the crease tangent with a cross tangent into that side. For a side
   * of two faces this is the regular B-spline cross derivative, exact. A side
   * of three faces refines on its own as a boundary ring whose dominant tangent
   * eigenvalues, about 0.580 across and 0.5 along the crease, stand clear of
   * the next, 0.410, so its exact tangents come from
   * `subdivisionRingEigenbasis`. Other sides take OpenSubdiv's masks, Biermann,
   * Levin and Zorin's (2000) for four or more faces and the
   * vertex-to-mean-of-crease-neighbours mask for one face. Those are
   * approximations with no exact replacement: under the standard crease rules a
   * side of four faces has a tie for its second tangent eigenvalue and a wider
   * side has two dominant eigenvalues above the crease's 0.5, while a side of
   * one face has a degenerate parametrisation, so the limit surface has no
   * tangent plane containing the crease there.
   *
   * With three or more sharp edges the vertex is a corner and stays put; each
   * sector's normal crosses the tangents of its two bounding crease curves,
   * which leave the corner along their edges, oriented by the sector's own
   * winding. A corner sector whose two crease curves leave in one line has no
   * tangent plane the curves determine, and takes the winding-weighted normal
   * of its ring quads instead.
   *
   * @param ring A one-ring whose sharpness is only 0 or 10.
   * @param vertex Vertex index, for the diagnostic.
   * @returns The limit position, the unit normal of each sector, and each ring
   *   face's sector.
   */
  export function limitSubdivisionRing(
    ring: IAutoMovieSubdivisionRing,
    vertex: number,
  ): IAutoMovieLimitSubdivisionRing.IResult {
    return readSubdivisionRingLimit(ring, vertex, subdivisionRingEigenbasis);
  }

  /**
   * Report how every pair of a model's parts meets: crossing, contained,
   * touching or apart, with the least gap between their surfaces and how much
   * of each lies inside the other.
   *
   * Every part is realized through `realizeGeometry`, primitives included, and
   * carried into the model frame by `placeModelPartMesh` with its
   * `modelPartMatrices` entry, as `measureModelCrossings` places its parts. One
   * record follows for every unordered pair, in model part order. A pair
   * crosses when `AutoMovieEngineMeshCrossingQuery.measure` finds a transverse
   * or coplanar crossing in either direction, which it can only where the two
   * placed boxes overlap. The gap is 0 for a crossing pair and otherwise the
   * least distance between the surfaces by `measureMeshGap`, for every pair
   * however far apart. Each share is the area of one part's triangles whose
   * centroids the other part's winding query, `createMeshWindingQuery`, finds
   * `inside`, divided by the part's whole area; one centroid stands for each
   * triangle, so a share resolves at the triangle size. A centroid too far from
   * the other part for its winding number to reach 0.5, by an exact solid-angle
   * bound, is decided without a query. The relation is the first that applies:
   * `crossing`; `contained` when either share is exactly 1; `touching` when the
   * gap is at most `options.contact`; `apart` otherwise.
   *
   * A gap below the contact distance keeps two faces from being coplanar, which
   * the strict crossing test may otherwise count as a coplanar crossing where
   * the faces are triangulated along different diagonals. The model is only
   * read. Throws on a missing or negative contact distance, on a part whose
   * index buffer is malformed or that has no triangle, naming the part, and
   * passes on the realization's and the crossing measure's own refusals.
   *
   * @param model A built model, whatever composed it.
   * @param options The contact distance in metres.
   * @returns One record per unordered part pair, in model part order.
   */
  export function measureModelContacts(
    model: IAutoMovieModel,
    options: IAutoMovieMeasureModelContacts.IOptions,
  ): IAutoMovieModelContact[] {
    const contact: number = options.contact;
    if (contact < 0)
      throw new Error(
        "Model contacts need a nonnegative contact distance in metres.",
      );
    const matrices: Map<IAutoMovieModelPart, number[] | null> =
      AutoMovieEngineModel.partMatrices(model);
    const parts: MeasureModelContactsIPlacedPart[] = model.parts.map(
      (part: IAutoMovieModelPart): MeasureModelContactsIPlacedPart => {
        const label: string = `model contact part "${part.id}"`;
        return surveyed(
          part.id,
          label,
          placeModelPartMesh(
            realizeGeometry(part.geometry).mesh,
            matrices.get(part) ?? null,
            label,
          ),
        );
      },
    );
    const contacts: IAutoMovieModelContact[] = [];
    for (let first: number = 0; first < parts.length; ++first)
      for (let second: number = first + 1; second < parts.length; ++second) {
        const here: MeasureModelContactsIPlacedPart = parts[first]!;
        const there: MeasureModelContactsIPlacedPart = parts[second]!;
        const overlap: boolean = [0, 1, 2].every(
          (axis: number): boolean =>
            here.low[axis]! <= there.high[axis]! &&
            there.low[axis]! <= here.high[axis]!,
        );
        const crossing: boolean =
          overlap &&
          (AutoMovieEngineMeshCrossingQuery.measure(here.mesh, there.mesh)
            .length > 0 ||
            AutoMovieEngineMeshCrossingQuery.measure(there.mesh, here.mesh)
              .length > 0);
        const gap: number = crossing
          ? 0
          : measureMeshGap(here.surface, there.surface);
        const inside: number = share(here, there);
        const otherInside: number = share(there, here);
        contacts.push({
          part: here.id,
          other: there.id,
          gap,
          inside,
          otherInside,
          relation: crossing
            ? "crossing"
            : inside === 1 || otherInside === 1
              ? "contained"
              : gap <= contact
                ? "touching"
                : "apart",
        });
      }
    return contacts;
  }

  /**
   * Wrap a procedural builder's positions and indices as a rigid mesh whose
   * vertex normals are computed from its own triangles.
   *
   * Each vertex normal is the normalized sum of its incident triangles'
   * unnormalized face normals, so larger faces weigh more and the winding
   * decides the side. `normalGroups` lists vertices that duplicate one smooth
   * point at a texture seam; their sums are pooled before normalizing so the
   * seam carries one normal while its positions and UVs stay separate. A vertex
   * no triangle uses keeps the zero vector. The arrays passed in become the
   * mesh's own and must not be reused by the caller; indices are trusted, since
   * every caller generates them.
   *
   * @param positions Packed XYZ positions in metres, adopted by the mesh.
   * @param indices Triangle corner indices, adopted by the mesh.
   * @param uvs Packed UVs adopted by the mesh, or `null` for none.
   * @param normalGroups Vertex sets that share one smooth normal.
   * @returns A mesh with computed normals and no skin.
   */
  export function meshOf(
    positions: number[],
    indices: number[],
    uvs: number[] | null = null,
    normalGroups: readonly (readonly number[])[] = [],
  ): IAutoMovieMesh {
    return {
      positions,
      normals: normalsOf(positions, indices, normalGroups),
      uvs,
      indices,
      skin: null,
    };
  }

  /**
   * Twice the signed area of the triangle `origin -> from -> to`, in square
   * metres: positive for a counter-clockwise turn, negative for clockwise, and
   * zero for collinear points.
   *
   * It is the free-form region kernel's raw orientation measure; callers
   * compare it against the absolute `AutoMovieEnginePlanarEpsilon`. The
   * architecture graph's `planarSide` asks the same question with a tolerance
   * that grows with the figure, which is why the two are not merged.
   *
   * @param origin Shared corner of both edges.
   * @param from End of the first edge.
   * @param to End of the second edge.
   * @returns `(from - origin) x (to - origin)`.
   */
  export function planarCross(
    origin: IAutoMoviePlanarPoint,
    from: IAutoMoviePlanarPoint,
    to: IAutoMoviePlanarPoint,
  ): number {
    return (
      (from.x - origin.x) * (to.y - origin.y) -
      (from.y - origin.y) * (to.x - origin.x)
    );
  }

  /**
   * Whether two closed segments share any point, touching included.
   *
   * Touching counts because a region whose rings meet at one point is not two
   * regions with a shared corner; it is a surface pinched to a line, the same
   * shape `buildWall` refuses when two openings meet at a corner. A proper
   * crossing needs each segment's endpoints on strictly opposite sides of the
   * other's line, each side more than `AutoMovieEnginePlanarEpsilon` from zero;
   * otherwise the segments meet when an endpoint of one is collinear with the
   * other within that absolute tolerance and its projection parameter lies in
   * [0, 1] widened by the same constant. A zero-length segment never reports a
   * touch through its own projection.
   *
   * @param fromA First endpoint of the first segment.
   * @param toA Second endpoint of the first segment.
   * @param fromB First endpoint of the second segment.
   * @param toB Second endpoint of the second segment.
   * @returns True when the closed segments share a point within tolerance.
   */
  export function planarSegmentsMeet(
    fromA: IAutoMoviePlanarPoint,
    toA: IAutoMoviePlanarPoint,
    fromB: IAutoMoviePlanarPoint,
    toB: IAutoMoviePlanarPoint,
  ): boolean {
    if (
      straddles(planarCross(fromB, toB, fromA), planarCross(fromB, toB, toA)) &&
      straddles(planarCross(fromA, toA, fromB), planarCross(fromA, toA, toB))
    )
      return true;
    const contacts: ReadonlyArray<
      readonly [
        IAutoMoviePlanarPoint,
        IAutoMoviePlanarPoint,
        IAutoMoviePlanarPoint,
      ]
    > = [
      [fromB, toB, fromA],
      [fromB, toB, toA],
      [fromA, toA, fromB],
      [fromA, toA, toB],
    ];
    return contacts.some(
      ([from, to, point]: readonly [
        IAutoMoviePlanarPoint,
        IAutoMoviePlanarPoint,
        IAutoMoviePlanarPoint,
      ]): boolean => {
        if (Math.abs(planarCross(from, to, point)) > AutoMovieEnginePlanarEpsilon)
          return false;
        const spanX: number = to.x - from.x;
        const spanY: number = to.y - from.y;
        const along: number =
          ((point.x - from.x) * spanX + (point.y - from.y) * spanY) /
          (spanX * spanX + spanY * spanY);
        return (
          along >= -AutoMovieEnginePlanarEpsilon &&
          along <= 1 + AutoMovieEnginePlanarEpsilon
        );
      },
    );
  }

  /**
   * Classify an off-edge point by the even-odd rule in a closed XY ring.
   *
   * The last corner joins the first. Either winding gives the same answer.
   * Apply the required boundary policy before calling this classifier.
   *
   * @param point Finite off-edge point in the ring's frame and units.
   * @param ring Finite corners in ring order.
   * @returns True when the ray crosses the ring an odd number of times.
   */
  export function pointInPlanarRing(
    point: IAutoMoviePlanarPoint,
    ring: readonly IAutoMoviePlanarPoint[],
  ): boolean {
    let inside: boolean = false;
    const probe: AutoMovieVector2Tuple = [point.x, point.y];
    for (let index: number = 0; index < ring.length; ++index) {
      const from: IAutoMoviePlanarPoint = ring[index]!;
      const to: IAutoMoviePlanarPoint = ring[(index + 1) % ring.length]!;
      const upward: boolean = to.y > probe[1];
      if (from.y > probe[1] === upward) continue;
      const side: number = AutoMovieEngineConstruction.orientSolidChart(
        [from.x, from.y],
        [to.x, to.y],
        probe,
      );
      if (upward ? side > 0 : side < 0) inside = !inside;
    }
    return inside;
  }

  /**
   * Append one triangle that owns its three corners and its own plane normal.
   *
   * A lofted quad is only planar when its two sections match, so the two halves
   * of a changing section's quad genuinely face different ways. Giving each
   * triangle its own corners is what lets each carry the normal its own plane
   * has, instead of one averaged direction that neither half points in.
   *
   * The normal is `(b - a) x (c - a)` normalized, so corners in
   * counter-clockwise order seen from outside give an outward normal. A
   * zero-area triangle has no plane and receives the zero vector as its
   * normal.
   *
   * @param target Buffers to append to; three vertices and one triangle are
   *   added.
   * @param corners Each corner's position in metres with its metric `u` and
   *   `v`, in winding order.
   */
  export function pushFlatTriangle(
    target: IAutoMovieMeshTarget,
    corners: readonly [
      readonly [IAutoMovieVector3, number, number],
      readonly [IAutoMovieVector3, number, number],
      readonly [IAutoMovieVector3, number, number],
    ],
  ): void {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(corners[1][0], corners[0][0]),
        AutoMovieEngineVector3.subtract(corners[2][0], corners[0][0]),
      ),
    );
    const base: number = target.positions.length / 3;
    for (const [point, u, v] of corners) {
      target.positions.push(point.x, point.y, point.z);
      target.normals.push(normal.x, normal.y, normal.z);
      target.uvs.push(u, v);
    }
    target.indices.push(base, base + 1, base + 2);
  }

  /**
   * Refine one admitted subdivision level into quads.
   *
   * Each parent corner creates one child quad in parent winding: vertex,
   * outgoing edge, face point and incoming edge. The two halves of a parent
   * edge inherit its decayed interior sharpness. Quad charts transfer corners,
   * midpoints and the centroid. Each nonquad cage corner starts its own
   * unit-square chart. Admitted UV rows follow the corresponding refinement,
   * and absent UVs stay absent. A point sum that overflows binary64 throws, as
   * {@link refineSubdivisionPoints} does.
   */
  export function refineSubdivisionLevel(
    level: IAutoMovieSubdivisionLevel,
  ): IAutoMovieSubdivisionLevel {
    const topology: IAutoMovieSubdivisionTopology = level.topology;
    const vertexCount: number = topology.vertexCount;
    const edgeCount: number = topology.edgeSharpness.length;
    const cornerCount: number = topology.faceVertices.length;
    const faceOffsets: number[] = topology.faceOffsets;
    const refined: IRefineSubdivisionLevelRefined = refineSubdivisionPoints(
      topology,
      level.positions,
    );

    const childOffsets: number[] = new Array<number>(cornerCount + 1);
    const childVertices: number[] = new Array<number>(cornerCount * 4);
    const parameterFaces: number[] = new Array<number>(cornerCount * 4);
    const parameterCorners: number[] = new Array<number>(cornerCount * 4);
    const parameterU: number[] = new Array<number>(cornerCount * 4);
    const parameterV: number[] = new Array<number>(cornerCount * 4);
    childOffsets[0] = 0;
    for (let f: number = 0; f < faceOffsets.length - 1; ++f) {
      const start: number = faceOffsets[f]!;
      const size: number = faceOffsets[f + 1]! - start;
      const split: boolean = level.cage && size !== 4;
      let centreU: number = 0;
      let centreV: number = 0;
      if (!split)
        for (let c: number = start; c < start + size; ++c) {
          centreU += level.parameterU[c]! / size;
          centreV += level.parameterV[c]! / size;
        }
      for (let k: number = 0; k < size; ++k) {
        const c: number = start + k;
        const after: number = start + ((k + 1) % size);
        const before: number = start + ((k + size - 1) % size);
        childOffsets[c + 1] = (c + 1) * 4;
        childVertices[c * 4] = topology.faceVertices[c]!;
        childVertices[c * 4 + 1] = vertexCount + topology.cornerEdges[c]!;
        childVertices[c * 4 + 2] = vertexCount + edgeCount + f;
        childVertices[c * 4 + 3] = vertexCount + topology.cornerEdges[before]!;
        const us: number[] = split
          ? [0, 1, 1, 0]
          : [
              level.parameterU[c]!,
              (level.parameterU[c]! + level.parameterU[after]!) / 2,
              centreU,
              (level.parameterU[c]! + level.parameterU[before]!) / 2,
            ];
        const vs: number[] = split
          ? [0, 0, 1, 1]
          : [
              level.parameterV[c]!,
              (level.parameterV[c]! + level.parameterV[after]!) / 2,
              centreV,
              (level.parameterV[c]! + level.parameterV[before]!) / 2,
            ];
        for (let j: number = 0; j < 4; ++j) {
          parameterFaces[c * 4 + j] = level.parameterFaces[c]!;
          parameterCorners[c * 4 + j] = split ? k : level.parameterCorners[c]!;
          parameterU[c * 4 + j] = us[j]!;
          parameterV[c * 4 + j] = vs[j]!;
        }
      }
    }

    const inherited: number[] = topology.edgeSharpness.map(
      (sharpness, edge): number =>
        topology.edgeCorners[2 * edge + 1] === -1
          ? 10
          : decaySubdivisionSharpness(sharpness),
    );
    const child: IAutoMovieSubdivisionTopology = buildSubdivisionTopology(
      vertexCount + edgeCount + faceOffsets.length - 1,
      childOffsets,
      childVertices,
      (a: number, b: number): number => {
        const corner: number = Math.min(a, b);
        const middle: number = Math.max(a, b);
        return corner < vertexCount &&
          middle >= vertexCount &&
          middle < vertexCount + edgeCount
          ? inherited[middle - vertexCount]!
          : 0;
      },
    );
    const uvs: IRefineSubdivisionLevelUvs | null =
      level.uvs === null || level.cornerUvs === null
        ? null
        : refineSubdivisionUvs(
            topology,
            level.uvs,
            level.cornerUvs,
            refined.masks,
          );
    return {
      topology: child,
      positions: refined.points,
      uvs: uvs?.uvs ?? null,
      cornerUvs: uvs?.cornerUvs ?? null,
      cage: false,
      parameterFaces,
      parameterCorners,
      parameterU,
      parameterV,
    };
  }

  /**
   * Compute vertex, edge and face points for one Catmull-Clark step.
   *
   * Read packed XYZ triples in the admitted topology's vertex order. Place new
   * vertices first, then edges and faces in their original orders. Face points
   * average corners, edge points blend a smooth four-point average with the
   * endpoint midpoint, and vertex points use the fan's sharpness mask. The
   * output also returns each vertex mask in vertex order. A face, edge or
   * vertex point sum that overflows binary64 throws before a zero weight or an
   * opposite infinity can turn it into an unreadable point.
   */
  export function refineSubdivisionPoints(
    topology: IAutoMovieSubdivisionTopology,
    positions: readonly number[],
  ): IAutoMovieRefineSubdivisionPoints.IResult {
    const vertexCount: number = topology.vertexCount;
    const edgeCount: number = topology.edgeSharpness.length;
    const faceCount: number = topology.faceOffsets.length - 1;
    const faceBase: number = vertexCount + edgeCount;
    const points: number[] = new Array<number>(3 * (faceBase + faceCount)).fill(
      0,
    );

    for (let f: number = 0; f < faceCount; ++f) {
      const start: number = topology.faceOffsets[f]!;
      const end: number = topology.faceOffsets[f + 1]!;
      const weight: number = 1 / (end - start);
      for (let c: number = start; c < end; ++c)
        for (let axis: number = 0; axis < 3; ++axis)
          points[(faceBase + f) * 3 + axis]! +=
            weight * positions[topology.faceVertices[c]! * 3 + axis]!;
      for (let axis: number = 0; axis < 3; ++axis)
        overflowed(points[(faceBase + f) * 3 + axis]!);
    }

    for (let e: number = 0; e < edgeCount; ++e) {
      const a: number = topology.edgeVertices[e * 2]!;
      const b: number = topology.edgeVertices[e * 2 + 1]!;
      const smooth: number = subdivisionEdgeSmoothness(
        topology.edgeSharpness[e]!,
      );
      const left: number =
        faceBase + topology.cornerFaces[topology.edgeCorners[e * 2]!]!;
      const right: number =
        smooth === 0
          ? left
          : faceBase + topology.cornerFaces[topology.edgeCorners[e * 2 + 1]!]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        const ends: number = positions[a * 3 + axis]! + positions[b * 3 + axis]!;
        overflowed(ends);
        points[(vertexCount + e) * 3 + axis] =
          smooth *
            ((ends + points[left * 3 + axis]! + points[right * 3 + axis]!) / 4) +
          (1 - smooth) * (ends / 2);
      }
    }

    const masks: IAutoMovieSubdivisionVertexMask[] =
      new Array<IAutoMovieSubdivisionVertexMask>(vertexCount);
    for (let v: number = 0; v < vertexCount; ++v) {
      const edges: number[] = topology.fanEdges.slice(
        topology.fanEdgeOffsets[v],
        topology.fanEdgeOffsets[v + 1],
      );
      const corners: number[] = topology.fanCorners.slice(
        topology.fanCornerOffsets[v],
        topology.fanCornerOffsets[v + 1],
      );
      const mask: IAutoMovieSubdivisionVertexMask = subdivisionVertexMask(
        edges.map((e: number): number => topology.edgeSharpness[e]!),
        corners.length,
      );
      masks[v] = mask;
      for (let axis: number = 0; axis < 3; ++axis) {
        let sum: number = mask.vertex * positions[v * 3 + axis]!;
        edges.forEach((e: number, i: number): void => {
          const far: number =
            topology.edgeVertices[e * 2]! + topology.edgeVertices[e * 2 + 1]! - v;
          sum += mask.edges[i]! * positions[far * 3 + axis]!;
        });
        corners.forEach((c: number, i: number): void => {
          sum +=
            mask.faces[i]! *
            points[(faceBase + topology.cornerFaces[c]!) * 3 + axis]!;
        });
        overflowed(sum);
        points[v * 3 + axis] = sum;
      }
    }
    return { points, masks };
  }

  /**
   * Apply one Catmull-Clark step to face-varying UVs with every UV boundary
   * pinned, OpenSubdiv's `FVAR_LINEAR_BOUNDARIES`.
   *
   * An edge is UV-continuous when it has two faces that name the same UV values
   * at both ends; a mesh boundary edge or a seam is a UV boundary. A UV value
   * at a vertex touching any UV boundary keeps its value, a UV boundary edge
   * gives each side the midpoint of that side's two values, and everything else
   * follows the same rules and masks as the positions, so creases sharpen UVs
   * alike. Each chart's boundary therefore stays the piecewise-linear polygon
   * of its cage UVs at every level while its interior smooths with the
   * surface.
   *
   * Child values are numbered as positions are: one per parent UV value, then
   * one per continuous edge or one per side of a UV boundary edge in edge
   * order, then one per face. Child corner `4 c + j` belongs to the child quad
   * of parent corner `c`, in the order vertex, out-edge, face, in-edge.
   *
   * @param topology Connectivity of the current level.
   * @param uvs Packed UV values of the current level.
   * @param cornerUvs UV value of every corner.
   * @param masks Vertex masks the positions used, one per vertex.
   * @returns Packed next-level UV values and the UV value of every child
   *   corner.
   */
  export function refineSubdivisionUvs(
    topology: IAutoMovieSubdivisionTopology,
    uvs: readonly number[],
    cornerUvs: readonly number[],
    masks: readonly IAutoMovieSubdivisionVertexMask[],
  ): IAutoMovieRefineSubdivisionUvs.IResult {
    const faceOffsets: number[] = topology.faceOffsets;
    const faceCount: number = faceOffsets.length - 1;
    const edgeCount: number = topology.edgeSharpness.length;
    const uvCount: number = uvs.length / 2;
    function next(c: number): number {
      return c + 1 < faceOffsets[topology.cornerFaces[c]! + 1]!
        ? c + 1
        : faceOffsets[topology.cornerFaces[c]!]!;
    }
    function previous(c: number): number {
      return c > faceOffsets[topology.cornerFaces[c]!]!
        ? c - 1
        : faceOffsets[topology.cornerFaces[c]! + 1]! - 1;
    }

    const continuous: boolean[] = new Array<boolean>(edgeCount);
    for (let e: number = 0; e < edgeCount; ++e) {
      const first: number = topology.edgeCorners[e * 2]!;
      const second: number = topology.edgeCorners[e * 2 + 1]!;
      continuous[e] =
        second !== -1 &&
        cornerUvs[first] === cornerUvs[next(second)] &&
        cornerUvs[next(first)] === cornerUvs[second];
    }

    const edgeUvs: number[] = new Array<number>(topology.cornerEdges.length);
    let edgeBase: number = uvCount;
    for (let e: number = 0; e < edgeCount; ++e) {
      const first: number = topology.edgeCorners[e * 2]!;
      const second: number = topology.edgeCorners[e * 2 + 1]!;
      edgeUvs[first] = edgeBase++;
      if (second !== -1)
        edgeUvs[second] = continuous[e] ? edgeUvs[first]! : edgeBase++;
    }
    const faceBase: number = edgeBase;
    const out: number[] = new Array<number>(2 * (faceBase + faceCount)).fill(0);

    for (let f: number = 0; f < faceCount; ++f) {
      const weight: number = 1 / (faceOffsets[f + 1]! - faceOffsets[f]!);
      for (let c: number = faceOffsets[f]!; c < faceOffsets[f + 1]!; ++c)
        for (let axis: number = 0; axis < 2; ++axis)
          out[(faceBase + f) * 2 + axis]! +=
            weight * uvs[cornerUvs[c]! * 2 + axis]!;
    }

    for (let e: number = 0; e < edgeCount; ++e) {
      const first: number = topology.edgeCorners[e * 2]!;
      const second: number = topology.edgeCorners[e * 2 + 1]!;
      const smooth: number = continuous[e]
        ? subdivisionEdgeSmoothness(topology.edgeSharpness[e]!)
        : 0;
      const crease: number = 1 - smooth;
      for (const side of second === -1 || continuous[e]
        ? [first]
        : [first, second]) {
        const from: number = cornerUvs[side]! * 2;
        const to: number = cornerUvs[next(side)]! * 2;
        const output: number = edgeUvs[side]! * 2;
        for (let axis: number = 0; axis < 2; ++axis) {
          const ends: number = uvs[from + axis]! + uvs[to + axis]!;
          const faces: number =
            smooth === 0
              ? 0
              : out[(faceBase + topology.cornerFaces[first]!) * 2 + axis]! +
                out[(faceBase + topology.cornerFaces[second]!) * 2 + axis]!;
          out[output + axis] =
            smooth * ((ends + faces) / 4) + crease * (ends / 2);
        }
      }
    }

    const pinned: boolean[] = new Array<boolean>(topology.vertexCount).fill(
      false,
    );
    for (let v: number = 0; v < topology.vertexCount; ++v)
      for (
        let at: number = topology.fanEdgeOffsets[v]!;
        at < topology.fanEdgeOffsets[v + 1]!;
        ++at
      )
        if (continuous[topology.fanEdges[at]!] === false) pinned[v] = true;
    const done: boolean[] = new Array<boolean>(uvCount).fill(false);
    for (let c: number = 0; c < topology.cornerEdges.length; ++c) {
      const value: number = cornerUvs[c]!;
      if (done[value]) continue;
      done[value] = true;
      const v: number = topology.faceVertices[c]!;
      if (pinned[v]) {
        out[value * 2] = uvs[value * 2]!;
        out[value * 2 + 1] = uvs[value * 2 + 1]!;
        continue;
      }
      const mask: IAutoMovieSubdivisionVertexMask = masks[v]!;
      const fanStart: number = topology.fanCornerOffsets[v]!;
      for (let axis: number = 0; axis < 2; ++axis) {
        let sum: number = mask.vertex * uvs[value * 2 + axis]!;
        for (let i: number = 0; i < mask.faces.length; ++i) {
          const corner: number = topology.fanCorners[fanStart + i]!;
          sum +=
            mask.edges[i]! * uvs[cornerUvs[next(corner)]! * 2 + axis]! +
            mask.faces[i]! *
              out[(faceBase + topology.cornerFaces[corner]!) * 2 + axis]!;
        }
        out[value * 2 + axis] = sum;
      }
    }

    const children: number[] = new Array<number>(
      topology.cornerEdges.length * 4,
    );
    for (let c: number = 0; c < topology.cornerEdges.length; ++c) {
      children[c * 4] = cornerUvs[c]!;
      children[c * 4 + 1] = edgeUvs[c]!;
      children[c * 4 + 2] = faceBase + topology.cornerFaces[c]!;
      children[c * 4 + 3] = edgeUvs[previous(c)]!;
    }
    return { uvs: out, cornerUvs: children };
  }

  /**
   * Refine the centre of an admitted quad one-ring and its neighbours.
   *
   * Centre, ordered edge neighbours and diagonal points retain their ring
   * layout. Each child diagonal averages the corresponding parent quad. The
   * edges and centre follow the Catmull-Clark sharpness rules, and the returned
   * edge sharpness values decay for the next step.
   */
  export function stepSubdivisionRing(
    ring: IAutoMovieSubdivisionRing,
  ): IAutoMovieSubdivisionRing {
    const faceCount: number = ring.diagonals.length / 3;
    return {
      ...prepareSubdivisionRingStep(ring.sharpness, faceCount)(ring),
      sharpness: ring.sharpness.map(decaySubdivisionSharpness),
    };
  }

  /**
   * How much of the smooth Catmull-Clark edge rule an edge of the given
   * sharpness takes; the rest is the sharp midpoint rule.
   *
   * DeRose, Kass and Truong (1998) use the sharp rule for sharpness of one or
   * more and interpolate linearly between the smooth and sharp edge points for
   * a fractional sharpness below one, so the smooth share is `1 - s` there and
   * zero from one upwards, including boundary edges at 10.
   *
   * @param sharpness Edge sharpness from 0 to 10.
   * @returns The weight of the smooth edge point, from 0 to 1.
   */
  export function subdivisionEdgeSmoothness(sharpness: number): number {
    return sharpness >= 1 ? 0 : 1 - sharpness;
  }

  /**
   * Estimate the limit point and tangent span of an admitted stationary quad
   * ring.
   *
   * Use sharpness 0 or 10 so the subdivision rule stays fixed. Affine iteration
   * gives the limit point, and two iterated zero-sum masks yield tangent
   * vectors. The vectors span the tangent plane without a prescribed
   * orientation or magnitude.
   */
  export function subdivisionRingEigenbasis(
    ring: IAutoMovieSubdivisionRing,
  ): IAutoMovieSubdivisionRingEigenbasis.IResult {
    return prepareSubdivisionRingEigenbasis(
      ring.sharpness,
      ring.diagonals.length / 3,
    )(ring);
  }

  /**
   * Compute the Catmull-Clark centre, edge and face weights for one fan.
   *
   * Use ordered incident sharpness values and the number of face points in the
   * fan. Zero or one sharp edge selects the smooth rule. Two select a crease
   * with weights 3/4, 1/8 and 1/8. Three or more retain the corner. If
   * sharpness decay changes rules, blend them using the mean of the sharpness
   * values that turn smooth, capped at one.
   */
  export function subdivisionVertexMask(
    sharpness: readonly number[],
    faceCount: number,
  ): IAutoMovieSubdivisionVertexMask {
    const child: number[] = sharpness.map(decaySubdivisionSharpness);
    const sharpParent: number = countSharp(sharpness);
    const parentMask: IAutoMovieSubdivisionVertexMask = ruleMask(
      sharpness,
      faceCount,
      sharpParent,
    );
    const sharpChild: number = countSharp(child);
    if (rank(sharpParent) === rank(sharpChild)) return parentMask;
    let sum: number = 0;
    let count: number = 0;
    sharpness.forEach((s: number, i: number): void => {
      if (s > 0 && child[i] === 0) {
        sum += s;
        ++count;
      }
    });
    const weight: number = Math.min(1, sum / count);
    const remainder: number = 1 - weight;
    const childMask: IAutoMovieSubdivisionVertexMask = ruleMask(
      child,
      faceCount,
      sharpChild,
    );
    return {
      vertex: weight * parentMask.vertex + remainder * childMask.vertex,
      edges: parentMask.edges.map(
        (w: number, i: number): number =>
          weight * w + remainder * childMask.edges[i]!,
      ),
      faces: parentMask.faces.map(
        (w: number, i: number): number =>
          weight * w + remainder * childMask.faces[i]!,
      ),
    };
  }

  /**
   * Build indexed triangles for a primitive from its dimensions.
   *
   * Authored dimensions must be finite and strictly positive. Positions are
   * local metres around the origin, with winding counterclockwise as seen from
   * outside. Curved primitives use sixteen angular segments. The sphere uses
   * twelve latitude intervals, and a capsule adds its cylindrical height
   * between the hemispheres. A plane uses the zero-height box topology. Extreme
   * finite dimensions can overflow derived geometry arithmetic.
   *
   * @param shape The primitive and its dimensions in metres.
   * @returns Fresh arrays for positions, normals and triangle indices.
   */
  export function tessellate(
    shape: IAutoMoviePrimitiveShape,
  ): IAutoMovieTessellation {
    switch (shape.type) {
      case "box":
        return box(shape.width, shape.height, shape.depth);
      case "plane":
        return box(shape.width, 0, shape.depth);
      case "sphere":
        return sphere(
          shape.radius,
          AutoMovieEnginePrimitiveRadialSegments,
          AutoMovieEnginePrimitiveSphereRings,
        );
      case "cylinder":
        return cylinder(
          shape.radius,
          shape.radius,
          shape.height,
          AutoMovieEnginePrimitiveRadialSegments,
        );
      case "cone":
        return cylinder(
          shape.radius,
          0,
          shape.height,
          AutoMovieEnginePrimitiveRadialSegments,
        );
      case "capsule":
        return sphere(
          shape.radius,
          AutoMovieEnginePrimitiveRadialSegments,
          AutoMovieEnginePrimitiveSphereRings,
          shape.height,
        );
    }
  }

  /**
   * Tessellate exactly the support surface that engine height queries read.
   *
   * The footprint is taken as the convex pieces whose union is the region
   * itself, so an L-shaped plate keeps its notch and a slab with an atrium void
   * is drawn with the void open. Drawing the hull instead would put floor under
   * a camera looking down the atrium while `surfaceContains` said there was
   * none, which is the same disagreement between the drawn ground and the
   * queried ground that this function exists to prevent.
   *
   * Level and planar patches fan each piece. Heightfields split each piece at
   * every lattice coordinate inside its plan bounds, clip each lattice cell
   * against the piece, and evaluate every resulting vertex through
   * {@link surfaceHeightAt}. Every vertex therefore sits exactly on the bilinear
   * rule that feet and placement queries obey; inside a cell the drawn surface
   * is the fan's planar interpolation of those vertices, which departs from the
   * bilinear patch where a cell is twisted.
   *
   * Positions are world metres with Y up, triangles face +Y, and vertices with
   * identical plan coordinates are shared, so their normals are the normalized
   * sum of the incident face normals.
   *
   * @param surface Support surface to draw.
   * @returns A new indexed mesh, or `null` when the footprint encloses no area.
   */
  export function tessellateSurface(
    surface: IAutoMovieSurface,
  ): IAutoMovieTessellation | null {
    const footprint: IAutoMovieFootprint =
      AutoMovieEngineSpace.surfaceFootprint(surface);
    const pieces: IAutoMovieVector3[][] =
      AutoMovieEngineSpace.footprintConvexPieces(footprint);
    if (pieces.length === 0) return null;
    if (surface.height?.kind !== "heightfield")
      return tessellatePolygons(surface, pieces);

    const rule: IAutoMovieHeightRule.IHeightfield = surface.height;
    const cells: IAutoMovieVector3[][] = [];
    for (const piece of pieces) {
      const xs: number[] = latticeCuts(
        Math.min(...piece.map((point: IAutoMovieVector3): number => point.x)),
        Math.max(...piece.map((point: IAutoMovieVector3): number => point.x)),
        rule.originX,
        rule.spacingX,
        rule.columns,
      );
      const zs: number[] = latticeCuts(
        Math.min(...piece.map((point: IAutoMovieVector3): number => point.z)),
        Math.max(...piece.map((point: IAutoMovieVector3): number => point.z)),
        rule.originZ,
        rule.spacingZ,
        rule.rows,
      );
      if (xs.length < 2 || zs.length < 2) continue;
      const clip = prepareClipConvexPlan(piece);
      for (let x: number = 0; x + 1 < xs.length; ++x)
        for (let z: number = 0; z + 1 < zs.length; ++z) {
          const clipped: IAutoMovieVector3[] = clip([
            { x: xs[x]!, y: 0, z: zs[z]! },
            { x: xs[x + 1]!, y: 0, z: zs[z]! },
            { x: xs[x + 1]!, y: 0, z: zs[z + 1]! },
            { x: xs[x]!, y: 0, z: zs[z + 1]! },
          ]);
          if (clipped.length >= 3) cells.push(clipped);
        }
    }
    return tessellatePolygons(surface, cells);
  }

  /**
   * Convert a primitive to an indexed {@link IAutoMovieMesh}.
   *
   * Uses {@link tessellate} for admission and geometry. The mesh has normals and
   * null UV and skin fields.
   *
   * @param shape The primitive and its dimensions in metres.
   * @returns A new mesh with caller-owned arrays.
   */
  export function tessellateToMesh(
    shape: IAutoMoviePrimitiveShape,
  ): IAutoMovieMesh {
    const tessellation: IAutoMovieTessellation = tessellate(shape);
    return {
      positions: tessellation.positions,
      normals: tessellation.normals,
      uvs: null,
      indices: tessellation.indices,
      skin: null,
    };
  }

  /**
   * Place an unskinned mesh by per-axis scale, unit quaternion and metre
   * translation.
   *
   * Positions and normals must be finite triples. Scale is finite and nonzero
   * per axis, and rotation's norm may differ from one by at most 1e-6. Normals
   * take inverse scale and rotation before normalization. Reflection reverses
   * triangle winding, and finite zero normals remain zero. The result owns its
   * arrays and carries the supplied UVs, colours, relief weights and physical
   * correspondence. Aliases are checked before and after placement.
   *
   * UVs retain their original chart values. For finishes expressed in metres,
   * build at the intended size and use rigid translation and rotation for
   * placement.
   */
  export function transformMesh(
    mesh: IAutoMovieMesh,
    transform: IAutoMovieMeshTransform,
  ): IAutoMovieMesh {
    if (mesh.skin !== null)
      throw new Error("procedural mesh transform does not accept skinning");
    const triangles: number[] = triangleIndicesOf(mesh, "mesh transform");
    if (mesh.physicalVertices !== undefined) AutoMovieEngineMath.resolveMeshPhysicalVertices(mesh);
    const translation: IAutoMovieVector3 = transform.translation ?? {
      x: 0,
      y: 0,
      z: 0,
    };
    const rotation: IAutoMovieQuaternion = transform.rotation ?? {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    };
    const rotationLength: number = Math.hypot(
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    );
    if (Math.abs(rotationLength - 1) > UNIT_QUATERNION_EPSILON)
      throw new Error("mesh transform rotation must be a unit quaternion");
    const scale: IAutoMovieVector3 = transform.scale ?? { x: 1, y: 1, z: 1 };
    if (scale.x === 0 || scale.y === 0 || scale.z === 0)
      throw new Error("mesh transform scale may not collapse an axis");
    const positions: number[] = [];
    for (let index: number = 0; index < mesh.positions.length; index += 3) {
      const position: IAutoMovieVector3 = {
        x: mesh.positions[index]!,
        y: mesh.positions[index + 1]!,
        z: mesh.positions[index + 2]!,
      };
      const scaled: IAutoMovieVector3 = {
        x: position.x * scale.x,
        y: position.y * scale.y,
        z: position.z * scale.z,
      };
      // Detects overflow of this code's own scaling before the rotation's zero
      // terms would turn it into an unreadable coordinate.
      if (!representableVector(scaled))
        throw new Error("mesh transform positions must remain finite");
      const placed: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        scaled,
      );
      const x: number = placed.x + translation.x,
        y: number = placed.y + translation.y,
        z: number = placed.z + translation.z;
      // Detects overflow of this code's own placement, not an invalid input.
      if (!representableVector({ x, y, z }))
        throw new Error("mesh transform positions must remain finite");
      positions.push(x, y, z);
    }
    const source: readonly number[] = mesh.normals ?? [];
    const normals: number[] = [];
    for (let index: number = 0; index < source.length; index += 3) {
      const normal: IAutoMovieVector3 = {
        x: source[index]!,
        y: source[index + 1]!,
        z: source[index + 2]!,
      };
      let inverse: IAutoMovieVector3 = {
        x: normal.x / scale.x,
        y: normal.y / scale.y,
        z: normal.z / scale.z,
      };
      // The first condition detects overflow of this code's own inverse scale,
      // not an invalid input; the rest select the underflow recovery.
      if (
        !representableVector(inverse) ||
        (normal.x !== 0 && Math.abs(inverse.x) < MINIMUM_NORMAL) ||
        (normal.y !== 0 && Math.abs(inverse.y) < MINIMUM_NORMAL) ||
        (normal.z !== 0 && Math.abs(inverse.z) < MINIMUM_NORMAL)
      )
        inverse = inverseScaleDirection(normal, scale);
      let turned: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(rotation, inverse),
      );
      // Both checks detect overflow of this code's own rotation, not an invalid
      // input; the first retries from the prenormalized direction.
      if (!representableVector(turned))
        turned = AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.normalize(inverse),
          ),
        );
      if (!representableVector(turned))
        throw new Error("mesh transform normals must remain finite");
      normals.push(turned.x, turned.y, turned.z);
    }
    const mirrored: boolean =
      Math.sign(scale.x) * Math.sign(scale.y) * Math.sign(scale.z) < 0;
    const indices: number[] = [];
    for (let index: number = 0; index < triangles.length; index += 3)
      indices.push(
        triangles[index]!,
        triangles[index + (mirrored ? 2 : 1)]!,
        triangles[index + (mirrored ? 1 : 2)]!,
      );
    const result: IAutoMovieMesh = {
      positions,
      normals: mesh.normals === null ? null : normals,
      uvs: mesh.uvs === null ? null : [...mesh.uvs],
      ...(mesh.colors === undefined ? {} : { colors: [...mesh.colors] }),
      ...(mesh.reliefWeights === undefined
        ? {}
        : { reliefWeights: [...mesh.reliefWeights] }),
      indices,
      skin: null,
      ...(mesh.physicalVertices === undefined
        ? {}
        : {
            physicalVertices: {
              sources: mesh.physicalVertices.sources.map(
                (
                  entry: IAutoMovieMeshPhysicalSource,
                ): IAutoMovieMeshPhysicalSource => ({
                  ...entry,
                }),
              ),
              vertices: mesh.physicalVertices.vertices.slice(),
            },
          }),
    };
    if (result.physicalVertices !== undefined)
      AutoMovieEngineMath.resolveMeshPhysicalVertices(result);
    return result;
  }

  interface IFeatureEdgeReader {
    convex: boolean;
    distance: (point: IAutoMovieVector3) => number;
  }

  function prepareFeatureEdge(
    edge: IAutoMovieMeasureFeatureEdges.IEdge,
  ): IFeatureEdgeReader {
    return {
      convex: edge.convex,
      distance: AutoMovieEngineMath.preparePointSegmentDistance(
        { ...edge.a },
        { ...edge.b },
      ),
    };
  }

  function readFeatureEdgeDistance(
    list: readonly number[] | undefined,
    reach: number,
    triangle: number,
    point: IAutoMovieVector3,
    edgeAt: (index: number) => IFeatureEdgeReader,
  ): IAutoMovieFeatureEdgeDistance.IResult {
    if (list === undefined)
      throw new Error(`feature edge triangle ${triangle} is not measured`);
    let convex: number = reach;
    let concave: number = reach;
    for (const index of list) {
      const edge: IFeatureEdgeReader = edgeAt(index);
      const distance: number = edge.distance(point);
      if (edge.convex) convex = Math.min(convex, distance);
      else concave = Math.min(concave, distance);
    }
    return { convex, concave };
  }

  function readSubdivisionRingLimit(
    ring: IAutoMovieSubdivisionRing,
    vertex: number,
    basisOf: (
      ring: IAutoMovieSubdivisionRing,
    ) => IAutoMovieSubdivisionRingEigenbasis.IResult,
  ): IAutoMovieLimitSubdivisionRing.IResult {
    const edgeCount: number = ring.sharpness.length;
    const faceCount: number = ring.diagonals.length / 3;
    const sharp: number[] = [];
    ring.sharpness.forEach((s: number, i: number): void => {
      if (s > 0) sharp.push(i);
    });
    if (sharp.length <= 1 && edgeCount < 3)
      throw new Error(
        `subdivision limit normal at vertex ${vertex} is undefined`,
      );
    if (sharp.length === 0) {
      const smooth: ILimitSubdivisionRingSmooth = smoothLimit(ring);
      return {
        position: smooth.position,
        normals: [limitSubdivisionRingUnit(smooth.normal, vertex)],
        sectors: new Array<number>(faceCount).fill(0),
      };
    }
    if (sharp.length === 1) {
      const basis: ILimitSubdivisionRingBasis = basisOf(ring);
      return {
        position: basis.limit,
        normals: [
          oriented(
            limitSubdivisionRingCross(basis.tangents[0]!, basis.tangents[1]!),
            winding(ring, 0, edgeCount),
            vertex,
          ),
        ],
        sectors: new Array<number>(faceCount).fill(0),
      };
    }

    const centre: number[] = ring.centre;
    function edge(i: number): number[] {
      return ring.edges.slice((i % edgeCount) * 3, (i % edgeCount) * 3 + 3);
    }
    let position: number[];
    if (sharp.length === 2) {
      const first: number[] = edge(sharp[0]!);
      const last: number[] = edge(sharp[1]!);
      position = centre.map(
        (x: number, axis: number): number =>
          (first[axis]! + 4 * x + last[axis]!) / 6,
      );
    } else position = centre.slice();
    const bounds: Array<[number, number]> = [];
    for (let t: number = 0; t + 1 < sharp.length; ++t)
      bounds.push([sharp[t]!, sharp[t + 1]!]);
    if (edgeCount === faceCount)
      bounds.push([sharp[sharp.length - 1]!, sharp[0]! + edgeCount]);
    const sectors: number[] = new Array<number>(faceCount).fill(0);
    const normals: number[][] = bounds.map(
      ([lead, trail]: [number, number], sector: number): number[] => {
        for (let i: number = lead; i < trail; ++i)
          sectors[i % edgeCount] = sector;
        const turn: number[] = winding(ring, lead, trail);
        if (sharp.length === 2 && trail - lead === 3) {
          const basis: ILimitSubdivisionRingBasisShape =
            basisOf(side(ring, lead, trail));
          return oriented(
            limitSubdivisionRingCross(basis.tangents[0]!, basis.tangents[1]!),
            turn,
            vertex,
          );
        }
        if (sharp.length === 2)
          return limitSubdivisionRingUnit(
            limitSubdivisionRingCross(
              AutoMovieEngineCurveMath64.sub(edge(lead), edge(trail)),
              crossTangent(ring, lead, trail),
            ),
            vertex,
          );
        const a: number[] = AutoMovieEngineCurveMath64.sub(edge(lead), centre);
        const b: number[] = AutoMovieEngineCurveMath64.sub(edge(trail), centre);
        const normal: number[] = limitSubdivisionRingCross(a, b);
        if (length(normal) <= 1e-9 * length(a) * length(b))
          return limitSubdivisionRingUnit(turn, vertex);
        return oriented(normal, turn, vertex);
      },
    );
    return { position, normals, sectors };
  }

  /* Bind the ring's topology and sharpness rules before reading coordinates. */
  function prepareSubdivisionRingStep(
    sharpness: readonly number[],
    faceCount: number,
  ): (ring: SubdivisionRingPoints) => SubdivisionRingPoints {
    const edgeCount: number = sharpness.length;
    const edgeRules = Array.from({ length: edgeCount }, (_, edge) => {
      const smooth: number = subdivisionEdgeSmoothness(sharpness[edge]!);
      return {
        smooth,
        crease: 1 - smooth,
        previous: (edge + edgeCount - 1) % edgeCount,
      };
    });
    const next: number[] = [];
    for (let face: number = 0; face < faceCount; ++face)
      next.push((face + 1) % edgeCount);
    const mask: IAutoMovieSubdivisionVertexMask = subdivisionVertexMask(
      sharpness,
      faceCount,
    );
    return (ring: SubdivisionRingPoints): SubdivisionRingPoints => {
      const diagonals: number[] = new Array<number>(faceCount * 3);
      for (let i: number = 0; i < faceCount; ++i) {
        const after: number = next[i]!;
        for (let axis: number = 0; axis < 3; ++axis)
          diagonals[i * 3 + axis] =
            (ring.centre[axis]! +
              ring.edges[i * 3 + axis]! +
              ring.diagonals[i * 3 + axis]! +
              ring.edges[after * 3 + axis]!) /
            4;
      }
      const edges: number[] = new Array<number>(edgeCount * 3);
      for (let i: number = 0; i < edgeCount; ++i) {
        const { smooth, crease, previous } = edgeRules[i]!;
        for (let axis: number = 0; axis < 3; ++axis) {
          const ends: number = ring.centre[axis]! + ring.edges[i * 3 + axis]!;
          edges[i * 3 + axis] =
            smooth === 0
              ? ends / 2
              : smooth *
                  ((ends +
                    diagonals[previous * 3 + axis]! +
                    diagonals[i * 3 + axis]!) /
                    4) +
                crease * (ends / 2);
        }
      }
      const centre: number[] = [0, 0, 0];
      for (let axis: number = 0; axis < 3; ++axis) {
        let sum: number = mask.vertex * ring.centre[axis]!;
        for (let i: number = 0; i < edgeCount; ++i)
          sum += mask.edges[i]! * ring.edges[i * 3 + axis]!;
        for (let i: number = 0; i < faceCount; ++i)
          sum += mask.faces[i]! * diagonals[i * 3 + axis]!;
        centre[axis] = sum;
      }
      return { centre, edges, diagonals };
    };
  }

  type SubdivisionRingPoints = Pick<
    IAutoMovieSubdivisionRing,
    "centre" | "edges" | "diagonals"
  >;

  type ISubdivisionRingEigenbasisReader = (
    ring: SubdivisionRingPoints,
  ) => IAutoMovieSubdivisionRingEigenbasis.IResult;

  function prepareSubdivisionRingEigenbasis(
    sharpness: readonly number[],
    faces: number,
  ): ISubdivisionRingEigenbasisReader {
    const edgeCoordinates: number = 3 * sharpness.length;
    const size: number = 1 + sharpness.length + faces;
    const matrix: number[][] = [];
    const step: (ring: SubdivisionRingPoints) => SubdivisionRingPoints =
      prepareSubdivisionRingStep(sharpness, faces);
    for (let j: number = 0; j < size; ++j) {
      const unit: number[] = new Array<number>(size * 3).fill(0);
      unit[j * 3] = 1;
      const refined: SubdivisionRingPoints = step({
        centre: unit.slice(0, 3),
        edges: unit.slice(3, 3 + edgeCoordinates),
        diagonals: unit.slice(3 + edgeCoordinates),
      });
      const column: number[] = [
        ...refined.centre,
        ...refined.edges,
        ...refined.diagonals,
      ];
      for (let i: number = 0; i < size; ++i)
        (matrix[i] ??= [])[j] = column[i * 3]!;
    }
    function times(w: readonly number[]): number[] {
      const out: number[] = new Array<number>(size).fill(0);
      for (let i: number = 0; i < size; ++i)
        for (let j: number = 0; j < size; ++j) out[j]! += w[i]! * matrix[i]![j]!;
      return out;
    }

    let limit: number[] = new Array<number>(size).fill(0);
    limit[0] = 1;
    let first: number[] = new Array<number>(size).fill(0);
    let second: number[] = new Array<number>(size).fill(0);
    first[0] = -1;
    first[1] = 1;
    second[0] = -1;
    second[size - 1] = 1;
    for (let step: number = 0; step < EIGEN_STEPS; ++step) {
      limit = times(limit);
      first = normalise(zeroSum(times(first)));
      second = zeroSum(times(second));
      const along: number = subdivisionRingEigenbasisDot(second, first);
      second = normalise(
        second.map((x: number, i: number): number => x - along * first[i]!),
      );
    }
    return (
      ring: SubdivisionRingPoints,
    ): IAutoMovieSubdivisionRingEigenbasis.IResult => {
      const points: number[] = [
        ...ring.centre,
        ...ring.edges,
        ...ring.diagonals,
      ];
      function apply(weights: readonly number[]): number[] {
        return [0, 1, 2].map((axis: number): number =>
          weights.reduce(
            (sum: number, weight: number, i: number): number =>
              sum + weight * points[i * 3 + axis]!,
            0,
          ),
        );
      }
      return { limit: apply(limit), tangents: [apply(first), apply(second)] };
    };
  }
}

/*
 * Whether converting a metre value to millimetres overflows binary64.
 */
function overflowsMillimetres(value: number): boolean {
  return Math.abs(value * 1000) === Infinity;
}

/*
 * Write the area vector `(b - a) x (c - a)` of three flat-XYZ vertices into
 * `out`, in square metres; its length is twice the triangle's area.
 * Returns: False when an edge difference or cross product of the finite
 * vertices overflows binary64.
 */
function writeAreaVector(
  positions: readonly number[],
  a: number,
  b: number,
  c: number,
  out: Float64Array,
): boolean {
  const ux: number = positions[3 * b]! - positions[3 * a]!;
  const uy: number = positions[3 * b + 1]! - positions[3 * a + 1]!;
  const uz: number = positions[3 * b + 2]! - positions[3 * a + 2]!;
  const vx: number = positions[3 * c]! - positions[3 * a]!;
  const vy: number = positions[3 * c + 1]! - positions[3 * a + 1]!;
  const vz: number = positions[3 * c + 2]! - positions[3 * a + 2]!;
  const products: readonly number[] = [
    uy * vz,
    uz * vy,
    uz * vx,
    ux * vz,
    ux * vy,
    uy * vx,
  ];
  out[0] = products[0]! - products[1]!;
  out[1] = products[2]! - products[3]!;
  out[2] = products[4]! - products[5]!;
  return ![ux, uy, uz, vx, vy, vz, ...products, out[0], out[1], out[2]].some(
    AutoMovieEngineMath.overflowsBinary64,
  );
}

/*
 * A vector divided componentwise by a positive scalar.
 */
function divideVector(
  vector: IAutoMovieVector3,
  scale: number,
): IAutoMovieVector3 {
  return {
    x: vector.x / scale,
    y: vector.y / scale,
    z: vector.z / scale,
  };
}

/*
 * Every vertex pair `(i, j)` with `i < j` of a run of `count` vertices, in
 * nested-loop order; a one-vertex run is its own zero-length pair `(0, 0)`.
 */
function vertexPairs(count: number): [number, number][] {
  if (count === 1) return [[0, 0]];
  const pairs: [number, number][] = [];
  for (let i: number = 0; i < count - 1; i++)
    for (let j: number = i + 1; j < count; j++) pairs.push([i, j]);
  return pairs;
}

/*
 * One field's vectors as XYZ arrays, read by index in the vertex loop.
 */
interface IPackedField {
  /*
   * Ellipsoid centre in metres.
   */
  center: number[];

  /*
   * Positive ellipsoid semi-axes in metres.
   */
  radius: number[];

  /*
   * Translation at full weight, in metres.
   */
  displacement: number[];

  /*
   * Dimensionless per-axis stretch of the offset from the centre.
   */
  stretch: number[];
}

/*
 * One triangle projected to the query plane, with depth as its third value.
 */
interface IProjectedTriangle {
  /*
   * First corner as `[u, v, depth]`.
   */
  a: number[];

  /*
   * Second corner as `[u, v, depth]`.
   */
  b: number[];

  /*
   * Third corner as `[u, v, depth]`.
   */
  c: number[];

  /*
   * Projected differences [b.u - a.u, c.v - a.v, b.v - a.v, c.u - a.u].
   */
  edges: readonly [number, number, number, number];

  /*
   * Twice the signed projected area, nonzero.
   */
  area: number;
}

/*
 * Detects overflow of this code's own intersection arithmetic, not an invalid
 * input. Three values per call keep the hot loop free of array allocation.
 */
function assertRayTrial(
  a: number,
  b: number,
  c: number,
  triangle: number,
): void {
  if (
    AutoMovieEngineMath.overflowsBinary64(a) ||
    AutoMovieEngineMath.overflowsBinary64(b) ||
    AutoMovieEngineMath.overflowsBinary64(c)
  )
    throw new Error(
      `Ray casting arithmetic overflows for triangle ${triangle}.`,
    );
}

/*
 * The flat hierarchy and edge table the ray queries read.
 */
interface IRayHierarchy {
  /*
   * Six bounds per node: XYZ minimum, then XYZ maximum.
   */
  box: Float64Array;

  /*
   * Left child per node, or -1 for a leaf.
   */
  leftChild: Int32Array;

  /*
   * Right child per node, or -1 for a leaf.
   */
  rightChild: Int32Array;

  /*
   * First position in `order` of a leaf's triangles.
   */
  first: Int32Array;

  /*
   * Number of a leaf's triangles; zero for an interior node.
   */
  span: Int32Array;

  /*
   * Original triangle ordinal at each traversal position.
   */
  order: Int32Array;

  /*
   * First corner and two edges, nine values per traversal position.
   */
  edge: Float64Array;
}

/*
 * Build the median-split hierarchy and the per-triangle edge table.
 *
 * Kept outside the caster's closure so the corner table and the growable
 * construction lists become garbage once the typed results exist.
 */
function buildRayHierarchy(
  positions: readonly number[],
  indices: readonly number[],
): IRayHierarchy {
  const count: number = indices.length / 3;
  // Triangle corners, flat: a, b, c for each triangle.
  const corner: Float64Array = new Float64Array(9 * count);
  for (let t: number = 0; t < count; ++t)
    for (let k: number = 0; k < 3; ++k)
      for (let axis: number = 0; axis < 3; ++axis)
        corner[9 * t + 3 * k + axis] =
          positions[3 * indices[3 * t + k]! + axis]!;
  const order: Int32Array = new Int32Array(count);
  for (let t: number = 0; t < count; ++t) order[t] = t;
  // Each triangle's centroid is fixed for all levels of the build.
  const centroids: Float64Array = new Float64Array(3 * count);
  for (let t: number = 0; t < count; ++t)
    for (let axis: number = 0; axis < 3; ++axis)
      centroids[3 * t + axis] = centroid(corner, t, axis);
  const bounds: number[] = [];
  const left: number[] = [];
  const right: number[] = [];
  const start: number[] = [];
  const size: number[] = [];
  function build(
    from: number,
    to: number,
    priorAxes: readonly number[],
    priorCompare?: (a: number, b: number) => number,
  ): number {
    const node: number = left.length;
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    const clow: number[] = [Infinity, Infinity, Infinity];
    const chigh: number[] = [-Infinity, -Infinity, -Infinity];
    for (let i: number = from; i < to; ++i) {
      const t: number = order[i]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        for (let k: number = 0; k < 3; ++k) {
          const value: number = corner[9 * t + 3 * k + axis]!;
          if (value < low[axis]!) low[axis] = value;
          if (value > high[axis]!) high[axis] = value;
        }
        const c: number = centroids[3 * t + axis]!;
        if (c < clow[axis]!) clow[axis] = c;
        if (c > chigh[axis]!) chigh[axis] = c;
      }
    }
    bounds.push(...low, ...high);
    left.push(-1);
    right.push(-1);
    start.push(from);
    size.push(to - from);
    let axis: number = 0;
    for (let candidate: number = 1; candidate < 3; candidate++)
      if (chigh[candidate]! - clow[candidate]! > chigh[axis]! - clow[axis]!)
        axis = candidate;
    if (to - from <= 4 || chigh[axis]! - clow[axis]! <= 0) {
      if (priorCompare !== undefined && to - from > 1)
        // Leaf order affects the raw sign of tied zero travel and early exits.
        order.subarray(from, to).sort(priorCompare);
      return node;
    }
    // PBRT v3 BVHAccel::recursiveBuild (EqualCounts) partitions at the median.
    // A stable sort would retain the parent order at equal centroids. Its key
    // is the most recent split axis first, with original ordinal as the last
    // tie break. Keep that key so the children have the same membership.
    const axes: readonly number[] = [
      axis,
      ...priorAxes.filter((prior: number): boolean => prior !== axis),
    ];
    const compare = (a: number, b: number): number => {
      for (const dimension of axes) {
        const x: number = centroids[3 * a + dimension]!;
        const y: number = centroids[3 * b + dimension]!;
        if (x < y) return -1;
        if (x > y) return 1;
      }
      return a - b;
    };
    const middle: number = from + Math.floor((to - from) / 2);
    partitionRayOrdinals(order, middle, from, to - 1, compare);
    left[node] = build(from, middle, axes, compare);
    right[node] = build(middle, to, axes, compare);
    size[node] = 0;
    return node;
  }
  if (count > 0) build(0, count, []);
  const edge: Float64Array = new Float64Array(9 * count);
  for (let i: number = 0; i < count; ++i) {
    const c: number = 9 * order[i]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      edge[9 * i + axis] = corner[c + axis]!;
      edge[9 * i + 3 + axis] = corner[c + 3 + axis]! - corner[c + axis]!;
      edge[9 * i + 6 + axis] = corner[c + 6 + axis]! - corner[c + axis]!;
    }
  }
  return {
    box: new Float64Array(bounds),
    leftChild: Int32Array.from(left),
    rightChild: Int32Array.from(right),
    first: Int32Array.from(start),
    span: Int32Array.from(size),
    order,
    edge,
  };
}

/*
 * Partition the inclusive ordinal range at its nth element in place.
 *
 * Floyd–Rivest selection adapted from mourner/quickselect, index.js,
 * c26429fd0a6f7b63b48a269e04748c34e8c0c5f4.
 *
 * ISC License
 * Copyright (c) 2024, Vladimir Agafonkin
 * Permission to use, copy, modify, and/or distribute this software for any purpose
 * with or without fee is hereby granted, provided that the above copyright notice
 * and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
 * REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
 * FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
 * INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
 * OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
 * TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
 * THIS SOFTWARE.
 */
function partitionRayOrdinals(
  order: Int32Array,
  nth: number,
  left: number,
  right: number,
  compare: (a: number, b: number) => number,
): void {
  while (left < right) {
    if (right - left > 600) {
      const count: number = right - left + 1;
      const rank: number = nth - left + 1;
      const logCount: number = Math.log(count);
      const sample: number = 0.5 * Math.exp((2 * logCount) / 3);
      const deviation: number =
        0.5 *
        Math.sqrt((logCount * sample * (count - sample)) / count) *
        (rank < count / 2 ? -1 : 1);
      const low: number = Math.max(
        left,
        Math.floor(nth - (rank * sample) / count + deviation),
      );
      const high: number = Math.min(
        right,
        Math.floor(nth + ((count - rank) * sample) / count + deviation),
      );
      partitionRayOrdinals(order, nth, low, high, compare);
    }

    const pivot: number = order[nth]!;
    let i: number = left;
    let j: number = right;
    swapRayOrdinals(order, left, nth);
    if (compare(order[right]!, pivot) > 0) swapRayOrdinals(order, left, right);
    while (i < j) {
      swapRayOrdinals(order, i, j);
      ++i;
      --j;
      while (compare(order[i]!, pivot) < 0) ++i;
      while (compare(order[j]!, pivot) > 0) --j;
    }
    if (compare(order[left]!, pivot) === 0) swapRayOrdinals(order, left, j);
    else swapRayOrdinals(order, ++j, right);
    if (j <= nth) left = j + 1;
    if (nth <= j) right = j - 1;
  }
}

/* Swap two entries of the ordinal range during partitioning. */
function swapRayOrdinals(order: Int32Array, i: number, j: number): void {
  const ordinal: number = order[i]!;
  order[i] = order[j]!;
  order[j] = ordinal;
}

/*
 * One triangle's centroid coordinate on one axis. A mean of finite values stays
 * bounded by them even when their plain sum overflows, so an overflowing sum is
 * averaged after scaling by the largest magnitude.
 */
function centroid(corner: Float64Array, t: number, axis: number): number {
  const a: number = corner[9 * t + axis]!;
  const b: number = corner[9 * t + 3 + axis]!;
  const c: number = corner[9 * t + 6 + axis]!;
  const scale: number = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
  // Coordinates past a third of the largest double can overflow their sum.
  if (scale <= Number.MAX_VALUE / 3) return (a + b + c) / 3;
  return ((a / scale + b / scale + c / scale) / 3) * scale;
}

/*
 * Travel along one axis from a coordinate to a box bound. A subnormal nonzero
 * direction component can have an infinite reciprocal while the quotient is
 * finite, so that case divides directly instead of multiplying.
 */
function slabTravel(
  bound: number,
  coordinate: number,
  inverse: number,
  component: number,
): number {
  const delta: number = bound - coordinate;
  // A zero component leaves no travel to a slab its origin lies on.
  if (delta === 0 && component === 0)
    throw new Error("Ray box travel is indeterminate.");
  // A subnormal component overflows its reciprocal; divide directly then.
  return inverse === Infinity || inverse === -Infinity
    ? delta / component
    : delta * inverse;
}

/*
 * One resident triangle in the snapshot.
 */
interface IResidentTriangle extends IAutoMovieMeshQueryHierarchy.IEntry {
  /*
   * Original triangle ordinal.
   */
  id: number;

  /*
   * Corners in the measured representation.
   */
  vertices: IAutoMovieVector3[];

  /*
   * Corners as binary64 source coordinates, for attachment seats.
   */
  reference: IAutoMovieVector3[];
}

type IPreparedSeparationNode = {
  corners: readonly IAutoMovieVector3[];
} & (
  | { type: "leaf"; triangles: readonly IResidentTriangle[] }
  | {
      type: "branch";
      left: IPreparedSeparationNode;
      right: IPreparedSeparationNode;
    }
);

/* Opposite corners give the full box extrema along each coordinate axis. */
function prepareSeparationNode(
  node: IAutoMovieMeshQueryHierarchy<IResidentTriangle>,
): IPreparedSeparationNode {
  const corners: IAutoMovieVector3[] = [node.low, node.high].map(
    (p): IAutoMovieVector3 => ({ x: p[0]!, y: p[1]!, z: p[2]! }),
  );
  return node.type === "leaf"
    ? { type: "leaf", corners, triangles: node.triangles }
    : {
        type: "branch",
        corners,
        left: prepareSeparationNode(node.left),
        right: prepareSeparationNode(node.right),
      };
}

/*
 * Whether a Float32-represented vertex stays finite. Detects overflow of this
 * code's own rounding, not an invalid input.
 */
function finiteVertex(p: IAutoMovieVector3): boolean {
  return !(
    AutoMovieEngineMath.overflowsBinary64(p.x) ||
    AutoMovieEngineMath.overflowsBinary64(p.y) ||
    AutoMovieEngineMath.overflowsBinary64(p.z)
  );
}

/*
 * The running nearest feature of one query, rewritten in place as it improves:
 * the owning triangle and its ordinal (Infinity before any), the nearest point,
 * the feature's unnormalized pseudonormal, the squared distance, which feature
 * it is, and whether it lies on an open sheet's rim.
 */
interface IBest {
  /*
   * Immutable triangle seed measured at this call's current point, if any.
   */
  seed: ITriangle | undefined;
  hit: ITriangle | undefined;
  point: number[];
  normal: ISignedMeshNormal | undefined;
  distance2: number;
  triangle: number;
  feature: IAutoMovieSignedMeshQueryHit["feature"];
  boundary: boolean;
}

/*
 * Use the original pseudonormal for the sign and its unit copy for output.
 */
interface ISignedMeshNormal {
  raw: number[];
  unit: number[];
}

/*
 * One welded edge: its lower and higher vertex identities, the sum of its
 * incident face normals (its pseudonormal), its incident triangle count, and
 * low-to-high uses minus high-to-low uses, zero when paired oppositely.
 */
interface IEdge {
  low: number;
  high: number;
  normal: ISignedMeshNormal;
  count: number;
  balance: number;
}

/*
 * One directed triangle edge as a closed segment: welded start and end
 * identities, start point, end minus start, its squared length, and the welded
 * edge it lies on.
 */
interface ITriangleSegment {
  from: number;
  to: number;
  point: number[];
  direction: number[];
  length2: number;
  edge: IEdge;
}

/*
 * One admitted triangle: its original ordinal, first corner `a`, edges `ab` and
 * `ac`, unit winding normal, the Gram terms `aa`, `bb`, `abac` and their
 * positive determinant for barycentric projection, and its three closed edge
 * segments in corner order.
 */
interface ITriangle extends IAutoMovieMeshQueryHierarchy.IEntry {
  id: number;
  a: number[];
  ab: number[];
  ac: number[];
  normal: ISignedMeshNormal;
  aa: number;
  bb: number;
  abac: number;
  determinant: number;
  segments: ITriangleSegment[];
}

/*
 * Componentwise difference, dot product, cross product and unit vector.
 */
function subtract(a: readonly number[], b: readonly number[]): number[] {
  return a.map((value: number, axis: number): number => value - b[axis]!);
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce(
    (total: number, value: number, axis: number): number =>
      total + value * b[axis]!,
    0,
  );
}

function cross(a: readonly number[], b: readonly number[]): number[] {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}

function unit(vector: readonly number[]): number[] {
  const length: number = Math.hypot(...vector);
  if (length <= 0 || AutoMovieEngineMath.overflowsBinary64(length))
    throw new Error(
      "Signed mesh features need nonzero normals without overflow.",
    );
  return vector.map((value: number): number => value / length);
}

/*
 * Nearest-first traversal of the hierarchy. A node is entered whenever its box
 * is no farther than the running best, and its children's box distances are
 * measured once here and passed down, so the order and pruning match a
 * traversal that re-measured them on entry without the repeated work. Leaf
 * bounds stop only on strict excess; the current-point seed was already
 * tested.
 */
function createSignedMeshQueryVisit(
  node: IAutoMovieMeshQueryHierarchy<ITriangle>,
  nodeBound: number,
  point: readonly number[],
  vertexNormals: ISignedMeshNormal[],
  rim: ReadonlySet<number>,
  best: IBest,
): void {
  if (nodeBound > best.distance2) return;
  if (node.type === "leaf") {
    // A triangle's own box bounds its distance from below exactly as a node's
    // box does, so one that cannot be as near as the running best is skipped
    // by the same rule before its projection.
    for (const triangle of node.triangles)
      if (
        triangle !== best.seed &&
        AutoMovieEngineGeometry.boundMeshQueryPoint(triangle, point, best.distance2) <= best.distance2
      )
        consider(point, triangle, vertexNormals, rim, best);
    return;
  }
  const left: number = AutoMovieEngineGeometry.boundMeshQueryPoint(
    node.left,
    point,
  );
  const right: number = AutoMovieEngineGeometry.boundMeshQueryPoint(
    node.right,
    point,
  );
  if (left <= right) {
    createSignedMeshQueryVisit(
      node.left,
      left,
      point,
      vertexNormals,
      rim,
      best,
    );
    createSignedMeshQueryVisit(
      node.right,
      right,
      point,
      vertexNormals,
      rim,
      best,
    );
  } else {
    createSignedMeshQueryVisit(
      node.right,
      right,
      point,
      vertexNormals,
      rim,
      best,
    );
    createSignedMeshQueryVisit(
      node.left,
      left,
      point,
      vertexNormals,
      rim,
      best,
    );
  }
}

/*
 * Projection onto the face interior, otherwise onto its three closed segments,
 * written into the running best when it wins.
 *
 * This is the query's whole inner loop, so it allocates nothing: coordinates
 * stay in locals and only a winning feature is recorded. A hit is taken when it
 * is strictly nearer, or equally near on a lower triangle, which keeps one
 * feature deterministic across traversal orders; within one triangle the first
 * of two equally near segments wins.
 */
function consider(
  point: readonly number[],
  t: ITriangle,
  normals: ISignedMeshNormal[],
  rim: ReadonlySet<number>,
  best: IBest,
): void {
  const px: number = point[0]!;
  const py: number = point[1]!;
  const pz: number = point[2]!;
  const nx: number = t.normal.raw[0]!;
  const ny: number = t.normal.raw[1]!;
  const nz: number = t.normal.raw[2]!;
  const ax: number = t.a[0]!;
  const ay: number = t.a[1]!;
  const az: number = t.a[2]!;
  const offset: number = (px - ax) * nx + (py - ay) * ny + (pz - az) * nz;
  const qx: number = px - offset * nx;
  const qy: number = py - offset * ny;
  const qz: number = pz - offset * nz;
  const vx: number = qx - ax;
  const vy: number = qy - ay;
  const vz: number = qz - az;
  const dab: number = vx * t.ab[0]! + vy * t.ab[1]! + vz * t.ab[2]!;
  const dac: number = vx * t.ac[0]! + vy * t.ac[1]! + vz * t.ac[2]!;
  const u: number = (dab * t.bb - dac * t.abac) / t.determinant;
  const w: number = (dac * t.aa - dab * t.abac) / t.determinant;
  if (u > 0 && w > 0 && u + w < 1) {
    const distance2: number = offset ** 2;
    if (
      distance2 < best.distance2 ||
      (distance2 === best.distance2 && t.id < best.triangle)
    ) {
      best.distance2 = distance2;
      best.hit = t;
      best.triangle = t.id;
      best.feature = "face";
      best.boundary = false;
      best.point[0] = qx;
      best.point[1] = qy;
      best.point[2] = qz;
      best.normal = t.normal;
    }
    return;
  }
  let nearest: number = Infinity;
  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  let normal: ISignedMeshNormal = t.normal;
  let feature: IAutoMovieSignedMeshQueryHit["feature"] = "edge";
  let boundary: boolean = false;
  for (const segment of t.segments) {
    const sx: number = segment.point[0]!;
    const sy: number = segment.point[1]!;
    const sz: number = segment.point[2]!;
    const ex: number = segment.direction[0]!;
    const ey: number = segment.direction[1]!;
    const ez: number = segment.direction[2]!;
    const ratio: number = Math.max(
      0,
      Math.min(
        1,
        ((px - sx) * ex + (py - sy) * ey + (pz - sz) * ez) / segment.length2,
      ),
    );
    const rx: number = sx + ratio * ex;
    const ry: number = sy + ratio * ey;
    const rz: number = sz + ratio * ez;
    const dx: number = px - rx;
    const dy: number = py - ry;
    const dz: number = pz - rz;
    const distance2: number = dx * dx + dy * dy + dz * dz;
    if (distance2 >= nearest) continue;
    const vertex: number | undefined =
      ratio === 0 ? segment.from : ratio === 1 ? segment.to : undefined;
    nearest = distance2;
    cx = rx;
    cy = ry;
    cz = rz;
    normal = vertex === undefined ? segment.edge.normal : normals[vertex]!;
    feature = vertex === undefined ? "edge" : "vertex";
    boundary =
      vertex === undefined ? segment.edge.count === 1 : rim.has(vertex);
  }
  if (
    nearest < best.distance2 ||
    (nearest === best.distance2 && t.id < best.triangle)
  ) {
    best.distance2 = nearest;
    best.hit = t;
    best.triangle = t.id;
    best.feature = feature;
    best.boundary = boundary;
    best.point[0] = cx;
    best.point[1] = cy;
    best.point[2] = cz;
    best.normal = normal;
  }
}

interface ICreateSupportSectionQueryPair {
  i: number;
  j: number;
  determinant: number;
  determinantSquared: number;
  residualSign: number;
  weak: boolean;
}

interface ICreateSupportSectionQueryVerticesEntry {
  pair: [number, number];
  tight: number[];
  point: [number, number];
}

interface ICreateSupportSectionQueryEvaluateResult {
  pair: [number, number];
  tight: number[];
  point: [number, number];
}

interface IFitSubdivisionDomainEquality {
  terms: Map<number, number>;
  target: readonly number[];
}

/*
 * Coordinates on the supplied orthonormal plane, in the caller's common unit.
 */
type Point = [number, number];

type IRadialIntegral = Pick<
  IAutoMovieIntegrateRadialField.IOutput,
  "integral" | "gradient"
>;

/*
 * Signed twice-area of two planar vectors.
 */
function integrateRadialFieldCross(a: Point, b: Point): number {
  return a[0] * b[1] - a[1] * b[0];
}

/*
 * Sutherland-Hodgman clipping against one nearest-site half-plane.
 */
function clip(polygon: Point[], normal: Point, constant: number): Point[] {
  const result: Point[] = [];
  for (let i: number = 0; i < polygon.length; ++i) {
    const a: Point = polygon[i]!;
    const b: Point = polygon[(i + 1) % polygon.length]!;
    const da: number = normal[0] * a[0] + normal[1] * a[1] - constant;
    const db: number = normal[0] * b[0] + normal[1] * b[1] - constant;
    // Detects overflow of this code's own signed distances, not an invalid
    // input.
    if (
      AutoMovieEngineMath.overflowsBinary64(da) ||
      AutoMovieEngineMath.overflowsBinary64(db)
    )
      throw new Error("Radial site clipping exceeds finite arithmetic");
    if (da <= 0) result.push(a);
    if ((da < 0 && db > 0) || (db < 0 && da > 0)) {
      // Scaling opposite signed distances first keeps their sum representable.
      const scale: number = Math.max(Math.abs(da), Math.abs(db));
      const left: number = Math.abs(da) / scale;
      const t: number = left / (left + Math.abs(db) / scale);
      const point: Point = [
        (1 - t) * a[0] + t * b[0],
        (1 - t) * a[1] + t * b[1],
      ];
      // Detects overflow of this code's own crossing, not an invalid input.
      if (
        AutoMovieEngineMath.overflowsBinary64(point[0]) ||
        AutoMovieEngineMath.overflowsBinary64(point[1])
      )
        throw new Error("Radial site clipping exceeds finite arithmetic");
      result.push(point);
    }
  }
  return result;
}

/*
 * Four-node rule integrates the supported edge polynomials of degree at most
 * six.
 */
function gauss(read: (t: number) => number, lo: number, hi: number): number {
  const middle: number = (lo + hi) / 2;
  const half: number = (hi - lo) / 2;
  return (
    half *
    (0.3478548451374538 *
      (read(middle - half * 0.8611363115940526) +
        read(middle + half * 0.8611363115940526)) +
      0.6521451548625461 *
        (read(middle - half * 0.3399810435848563) +
          read(middle + half * 0.3399810435848563)))
  );
}

/*
 * Radial divergence primitive inside the support, polynomial in squared radius.
 */
function flux(s: number, q0: number, radius2: number, power: 2 | 3): number {
  const t: number = s / radius2;
  return power === 2
    ? (q0 * q0) / 2 - (q0 * t) / 2 + (t * t) / 6
    : (q0 * q0 * q0) / 2 -
        (3 * q0 * q0 * t) / 4 +
        (q0 * t * t) / 2 -
        (t * t * t) / 8;
}

/*
 * Integrate one sphere over its nearest-site cell, with zero field outside its
 * disk.
 */
function integrate(
  polygon: Point[],
  site: IAutoMovieIntegrateRadialField.ISite,
  radius2: number,
  power: 2 | 3,
): IRadialIntegral {
  const q0: number = 1 - (site.z * site.z) / radius2;
  const result: IRadialIntegral = { integral: 0, gradient: [0, 0] };
  if (q0 <= 0 || polygon.length < 3) return result;
  const support2: number = radius2 * q0;
  const exterior: number = (radius2 * q0 ** (power + 1)) / (2 * (power + 1));
  for (let i: number = 0; i < polygon.length; ++i) {
    const original: Point = polygon[i]!;
    const next: Point = polygon[(i + 1) % polygon.length]!;
    const a: Point = [original[0] - site.x, original[1] - site.y];
    const edge: Point = [next[0] - original[0], next[1] - original[1]];
    const aa: number = edge[0] * edge[0] + edge[1] * edge[1];
    if (aa === 0) continue;
    const bb: number = 2 * (a[0] * edge[0] + a[1] * edge[1]);
    const cc: number = a[0] * a[0] + a[1] * a[1] - support2;
    const scale: number = Math.max(aa, Math.abs(bb), Math.abs(cc));
    // Detects overflow of this code's own quadratic coefficients, not an
    // invalid input.
    if (scale === Infinity)
      throw new Error("Radial support intersection exceeds finite arithmetic");
    // Coefficients have squared coordinate units. Dividing all three by one
    // scale preserves the edge roots without squaring that unit scale again.
    const scaledA: number = aa / scale;
    const scaledB: number = bb / scale;
    const scaledC: number = cc / scale;
    const discriminant: number = scaledB * scaledB - 4 * scaledA * scaledC;
    const cuts: number[] = [0, 1];
    if (discriminant > 0) {
      const root: number = Math.sqrt(discriminant);
      for (const t of [
        (-scaledB - root) / (2 * scaledA),
        (-scaledB + root) / (2 * scaledA),
      ])
        if (t > 0 && t < 1) cuts.push(t);
    }
    cuts.sort((a: number, b: number): number => a - b);
    function square(t: number): number {
      return (a[0] + t * edge[0]) ** 2 + (a[1] + t * edge[1]) ** 2;
    }
    for (let k: number = 0; k + 1 < cuts.length; ++k) {
      const lo: number = cuts[k]!;
      const hi: number = cuts[k + 1]!;
      const middleSquare: number = square((lo + hi) / 2);
      // Detects overflow of this code's own distance, not an invalid input.
      if (middleSquare === Infinity)
        throw new Error("Radial support distance exceeds finite arithmetic");
      if (middleSquare <= support2) {
        result.integral +=
          integrateRadialFieldCross(a, edge) *
          gauss(
            (t: number): number => flux(square(t), q0, radius2, power),
            lo,
            hi,
          );
        const height: number = gauss(
          (t: number): number => Math.max(0, q0 - square(t) / radius2) ** power,
          lo,
          hi,
        );
        result.gradient[0] += edge[1] * height;
        result.gradient[1] -= edge[0] * height;
      } else {
        const first: Point = [a[0] + lo * edge[0], a[1] + lo * edge[1]];
        const last: Point = [a[0] + hi * edge[0], a[1] + hi * edge[1]];
        const numerator: number = integrateRadialFieldCross(first, last);
        const denominator: number = first[0] * last[0] + first[1] * last[1];
        // Detects overflow of this code's own flux terms, not an invalid
        // input.
        if (
          AutoMovieEngineMath.overflowsBinary64(numerator) ||
          AutoMovieEngineMath.overflowsBinary64(denominator)
        )
          throw new Error("Radial exterior flux exceeds finite arithmetic");
        result.integral += exterior * Math.atan2(numerator, denominator);
      }
    }
  }
  return result;
}

/*
 * Prepare the triangle's geometry for exact distance reads from segments.
 */
function prepareSegmentTriangleDistance(
  triangle: IAutoMovieVector3[],
): (segment: solveClosestSegmentParameters.IPreparedClosestSegment, end: IAutoMovieVector3) => number {
  const [p, q, r]: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] =
    triangle as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  const edgePQ = solveClosestSegmentParameters.prepareClosestSegment(p, q);
  const edgeQR = solveClosestSegmentParameters.prepareClosestSegment(q, r);
  const edgeRP = solveClosestSegmentParameters.prepareClosestSegment(r, p);
  const pq: IAutoMovieVector3 = edgePQ.span;
  const qr: IAutoMovieVector3 = edgeQR.span;
  const rp: IAutoMovieVector3 = edgeRP.span;
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    pq,
    AutoMovieEngineVector3.subtract(r, p),
  );
  const area: number = AutoMovieEngineVector3.dot(n, n);
  const normalLength: number = Math.sqrt(area);
  const distancePQ: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistance(p, q);
  const distanceQR: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistance(q, r);
  const distanceRP: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistance(r, p);
  function inside(x: IAutoMovieVector3): boolean {
    return (
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.cross(pq, AutoMovieEngineVector3.subtract(x, p)),
        n,
      ) >= 0 &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.cross(qr, AutoMovieEngineVector3.subtract(x, q)),
        n,
      ) >= 0 &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.cross(rp, AutoMovieEngineVector3.subtract(x, r)),
        n,
      ) >= 0
    );
  }
  function pointDistance(x: IAutoMovieVector3): number {
    if (area > 0) {
      const height: number =
        AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(x, p), n) / area;
      const foot: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        x,
        AutoMovieEngineVector3.scale(n, height),
      );
      if (inside(foot)) return Math.abs(height) * normalLength;
    }
    return Math.min(distancePQ(x), distanceQR(x), distanceRP(x));
  }
  return (segment: solveClosestSegmentParameters.IPreparedClosestSegment, b: IAutoMovieVector3): number => {
    const a: IAutoMovieVector3 = segment.start;
    const da: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(a, p),
      n,
    );
    const db: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(b, p),
      n,
    );
    // The segment pierces the triangle's plane inside the triangle.
    if (area > 0 && da * db <= 0 && da !== db) {
      const hit: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        a,
        AutoMovieEngineVector3.scale(segment.span, da / (da - db)),
      );
      if (inside(hit)) return 0;
    }
    return Math.min(
      pointDistance(a),
      pointDistance(b),
      solveClosestSegmentParameters.closestPreparedSegmentPoints(segment, edgePQ).distance,
      solveClosestSegmentParameters.closestPreparedSegmentPoints(segment, edgeQR).distance,
      solveClosestSegmentParameters.closestPreparedSegmentPoints(segment, edgeRP).distance,
    );
  };
}

interface IMeasureFeatureEdgesSidesEntry {
  a: number;
  b: number;
  triangles: number[];
}

interface IMeasureFeatureEdgesSide {
  a: number;
  b: number;
  triangles: number[];
}

/*
 * One triangle projected to the clearance plane, depth as the third value.
 */
interface MeasureMeshClearanceIProjectedTriangle {
  /*
   * Corners as `[u, v, depth]`.
   */
  points: number[][];

  /*
   * Original vertex indices of the corners.
   */
  vertices: number[];

  /*
   * Original triangle ordinal.
   */
  ordinal: number;

  /*
   * Twice the signed projected area; zero for a triangle parallel to the axis.
   */
  area: number;

  /*
   * Projected box as `[minU, minV, maxU, maxV]`.
   */
  bounds: number[];
}

/*
 * A node of the back-triangle tree: a leaf of triangles or two children.
 */
type ITriangleTree = ITriangleLeaf | ITriangleBranch;

interface ITriangleLeaf {
  type: "leaf";
  /*
   * Projected box as `[minU, minV, maxU, maxV]` enclosing the subtree.
   */
  bounds: number[];
  triangles: MeasureMeshClearanceIProjectedTriangle[];
}

interface ITriangleBranch {
  type: "branch";
  bounds: number[];
  children: [ITriangleTree, ITriangleTree];
}

/*
 * Build a balanced index over projected triangles by widest-axis median. Eight
 * triangles per leaf is a traversal cost choice, never a geometry sample count:
 * every leaf triangle still receives its own inclusive bounds test. Halved
 * spans and quarter-coordinate centre differences keep ordering arithmetic
 * finite even when the full coordinate range would overflow.
 */
function triangleTree(list: MeasureMeshClearanceIProjectedTriangle[]): ITriangleTree | null {
  if (list.length === 0) return null;
  const bounds: number[] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const triangle of list)
    for (let axis: number = 0; axis < 2; axis++) {
      bounds[axis] = Math.min(bounds[axis]!, triangle.bounds[axis]!);
      bounds[axis + 2] = Math.max(
        bounds[axis + 2]!,
        triangle.bounds[axis + 2]!,
      );
    }
  if (list.length <= 8) return { type: "leaf", bounds, triangles: list };
  const axis: number =
    bounds[2]! / 2 - bounds[0]! / 2 >= bounds[3]! / 2 - bounds[1]! / 2 ? 0 : 1;
  const ordered: MeasureMeshClearanceIProjectedTriangle[] = [...list].sort(
    (a: MeasureMeshClearanceIProjectedTriangle, b: MeasureMeshClearanceIProjectedTriangle): number =>
      a.bounds[axis]! / 4 +
      a.bounds[axis + 2]! / 4 -
      (b.bounds[axis]! / 4 + b.bounds[axis + 2]! / 4),
  );
  const middle: number = Math.floor(ordered.length / 2);
  // Both nonempty children follow from length > 8 and the interior median.
  return {
    type: "branch",
    bounds,
    children: [
      triangleTree(ordered.slice(0, middle))!,
      triangleTree(ordered.slice(middle))!,
    ],
  };
}

/*
 * Inclusive overlap preserves boundary contacts and rejects only proven gaps.
 */
function overlaps(a: number[], b: number[]): boolean {
  return a[0]! <= b[2]! && a[2]! >= b[0]! && a[1]! <= b[3]! && a[3]! >= b[1]!;
}

/*
 * Every tree triangle whose projected box overlaps `bounds`, inclusively.
 */
function* overlappingTriangles(
  tree: ITriangleTree | null,
  bounds: number[],
): Generator<MeasureMeshClearanceIProjectedTriangle> {
  if (tree === null || !overlaps(tree.bounds, bounds)) return;
  if (tree.type === "leaf") {
    for (const triangle of tree.triangles)
      if (overlaps(triangle.bounds, bounds)) yield triangle;
  } else
    for (const child of tree.children)
      yield* overlappingTriangles(child, bounds);
}

/*
 * The projected `[u, v, depth]` component order for one depth axis.
 */
function depthAxes(axis: "x" | "y" | "z"): readonly number[] {
  return { x: [1, 2, 0], y: [2, 0, 1], z: [0, 1, 2] }[axis];
}

/*
 * Admit a mesh and project each of its triangles.
 */
function triangles(
  mesh: IAutoMovieMesh,
  axes: readonly number[],
): MeasureMeshClearanceIProjectedTriangle[] {
  const indices: number[] = AutoMovieEngineGeometry.triangleIndicesOf(
    mesh,
    "Mesh clearance (complete triangle buffers)",
  );
  const result: MeasureMeshClearanceIProjectedTriangle[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const vertices: number[] = indices.slice(i, i + 3);
    const points: number[][] = vertices.map((id: number): number[] =>
      axes.map(
        (component: number): number => mesh.positions[3 * id + component]!,
      ),
    );
    const a: number[] = points[0]!;
    const b: number[] = points[1]!;
    const c: number[] = points[2]!;
    const area: number = AutoMovieEngineMath.orient2d(a, b, c);
    if (AutoMovieEngineMath.overflowsBinary64(area))
      throw new Error("Mesh clearance projected area must remain finite.");
    result.push({
      points,
      vertices,
      ordinal: i / 3,
      area,
      bounds: [
        Math.min(a[0]!, b[0]!, c[0]!),
        Math.min(a[1]!, b[1]!, c[1]!),
        Math.max(a[0]!, b[0]!, c[0]!),
        Math.max(a[1]!, b[1]!, c[1]!),
      ],
    });
  }
  return result;
}

/*
 * Barycentric weights of a projected point in a projected triangle.
 */
function barycentric(triangle: MeasureMeshClearanceIProjectedTriangle, p: number[]): number[] {
  const a: number[] = triangle.points[0]!;
  const b: number[] = triangle.points[1]!;
  const c: number[] = triangle.points[2]!;
  const beta: number = AutoMovieEngineMath.orient2d(a, p, c) / triangle.area;
  const gamma: number = AutoMovieEngineMath.orient2d(a, b, p) / triangle.area;
  return [1 - beta - gamma, beta, gamma];
}

/*
 * The triangle's depth at the given barycentric weights.
 */
function depth(triangle: MeasureMeshClearanceIProjectedTriangle, weights: number[]): number {
  return (
    triangle.points[0]![2]! * weights[0]! +
    triangle.points[1]![2]! * weights[1]! +
    triangle.points[2]![2]! * weights[2]!
  );
}

/*
 * Sutherland-Hodgman clipping of a projected polygon against one triangle,
 * keeping the inclusive inside so touching boundaries survive.
 */
function prepareMeshClearanceClip(
  triangle: MeasureMeshClearanceIProjectedTriangle,
): (points: number[][]) => number[][] {
  const sign: number = Math.sign(triangle.area);
  const distances: ((point: number[]) => number)[] = triangle.points.map(
    (a: number[], edge: number): ((point: number[]) => number) => {
      const b: number[] = triangle.points[(edge + 1) % 3]!;
      return (point: number[]): number => {
        const distance: number =
          sign * AutoMovieEngineMath.orient2d(a, b, point);
        if (AutoMovieEngineMath.overflowsBinary64(distance))
          throw new Error("Mesh clearance clipping must remain finite.");
        return distance;
      };
    },
  );
  function intersect(
    previous: number[],
    current: number[],
    dp: number,
    dc: number,
  ): number[] {
    // Normalize before dividing so opposite finite signs cannot overflow dp-dc.
    const scale: number = Math.max(Math.abs(dp), Math.abs(dc));
    const t: number = dp / scale / (dp / scale - dc / scale);
    return [
      previous[0]! * (1 - t) + current[0]! * t,
      previous[1]! * (1 - t) + current[1]! * t,
    ];
  }
  return (points: number[][]): number[][] => {
    let polygon: number[][] = points;
    for (const distance of distances)
      polygon = clipPlanarPolygonEdge(polygon, distance, 0, intersect);
    return polygon;
  };
}

interface IMeasureMeshClearanceResultItem {
  triangle: number;
  minimum: number;
}

interface IMinimizeMeshClearanceMeasuredItem {
  triangle: number;
  minimum: number;
}

interface IMinimizeMeshClearanceConstraint {
  group: number;
  row: IAutoMovieQuadraticRow;
}

interface IMinimizeMeshClearanceSolved {
  travel: number[];
}

/*
 * Sum one placed coordinate term by term, refusing the first product or
 * partial sum of finite operands that overflows binary64.
 */
function place(origin: number, terms: readonly number[]): number {
  let sum: number = origin;
  for (const term of terms) {
    sum += term;
    // Detects overflow of this code's own placement terms, not an invalid
    // input.
    if (
      AutoMovieEngineMath.overflowsBinary64(term) ||
      AutoMovieEngineMath.overflowsBinary64(sum)
    )
      throw new Error("Surface placement overflows its coordinates.");
  }
  return sum;
}

/*
 * One directed use of an undirected edge by a source triangle.
 */
interface IEdgeUse {
  triangle: number;
  a: number;
  b: number;
}

/*
 * Welded corner id of every vertex: vertices whose three rounded lattice
 * indices agree share one id, numbered from zero in first-seen order.
 *
 * Each axis interns its lattice index to an ordinal below the vertex count,
 * then the xy pair and the cell are interned from two such ordinals packed as
 * `first * vertexCount + second`. Both factors are below the vertex count, so
 * distinct pairs never share a key. A `Map` treats `-0` and `0` as one key, so
 * a coordinate that rounds to negative zero welds with zero.
 * Parameter positions: Flat xyz buffer.
 * Parameter vertexCount: Vertices in it, whose square is a safe integer.
 * Parameter weld: Lattice cells per unit of length, positive and finite.
 * Returns: One id per vertex.
 */
function weldCells(
  positions: ArrayLike<number>,
  vertexCount: number,
  weld: number,
): Int32Array {
  /*
   * The result, one welded id per vertex.
   */
  const cellOf: Int32Array = new Int32Array(vertexCount);

  /*
   * Ordinal by lattice index, one table per axis.
   */
  const axes: [Map<number, number>, Map<number, number>, Map<number, number>] =
    [new Map(), new Map(), new Map()];

  /*
   * Ordinal by packed x and y ordinals.
   */
  const pairs: Map<number, number> = new Map();

  /*
   * Welded id by packed pair ordinal and z ordinal.
   */
  const cells: Map<number, number> = new Map();

  /*
   * The current vertex's three axis ordinals, reused across vertices.
   */
  const ordinal: [number, number, number] = [0, 0, 0];
  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    for (let axis: number = 0; axis < 3; ++axis) {
      /*
       * Nearest whole cell along this axis.
       */
      const coordinate: number = positions[3 * vertex + axis]!;
      const lattice: number = Math.round(coordinate * weld);
      // Scaling to the weld lattice can overflow a finite coordinate.
      if (Math.abs(lattice) === Infinity)
        throw new Error(
          `measureAutoMovieMeshDefects: vertex ${vertex} has no lattice cell`,
        );
      ordinal[axis] = intern(axes[axis]!, lattice);
    }
    cellOf[vertex] = intern(
      cells,
      intern(pairs, ordinal[0] * vertexCount + ordinal[1]) * vertexCount +
        ordinal[2],
    );
  }
  return cellOf;
}

/*
 * The ordinal of a key in an interning table, assigned from zero in first-seen
 * order.
 * Parameter table: Ordinal by key; a new key is added with the table's size as its
 * ordinal.
 * Parameter key: Key to look up.
 * Returns: The key's ordinal, which equals the table's former size when the key
 * is new.
 */
function intern(table: Map<number, number>, key: number): number {
  /*
   * The ordinal already assigned, if any.
   */
  const known: number | undefined = table.get(key);
  if (known !== undefined) return known;

  /*
   * The next free ordinal.
   */
  const next: number = table.size;
  table.set(key, next);
  return next;
}

/*
 * A triangle's aspect: its longest edge squared divided by twice its area,
 * dimensionless.
 *
 * Twice the area is the length of the cross product of two edge vectors. With
 * `L` the longest edge and `h` the height standing on it, twice the area is `L
 * h`, so the aspect is `L / h`. Collinear corners give a zero cross product and
 * an infinite aspect.
 * Parameter positions: Flat xyz buffer.
 * Parameter a: First corner's vertex index.
 * Parameter b: Second corner's vertex index.
 * Parameter c: Third corner's vertex index.
 * Returns: The aspect, at least `2 / sqrt(3)`.
 */
function aspectOf(
  positions: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
): number {
  /*
   * Edge vector from `a` to `b`.
   */
  const ab: [number, number, number] = [
    positions[3 * b]! - positions[3 * a]!,
    positions[3 * b + 1]! - positions[3 * a + 1]!,
    positions[3 * b + 2]! - positions[3 * a + 2]!,
  ];

  /*
   * Edge vector from `a` to `c`.
   */
  const ac: [number, number, number] = [
    positions[3 * c]! - positions[3 * a]!,
    positions[3 * c + 1]! - positions[3 * a + 1]!,
    positions[3 * c + 2]! - positions[3 * a + 2]!,
  ];

  function edgeRange(): number {
    return Math.max(
      Math.abs(ab[0]),
      Math.abs(ab[1]),
      Math.abs(ab[2]),
      Math.abs(ac[0]),
      Math.abs(ac[1]),
      Math.abs(ac[2]),
    );
  }
  let range: number = edgeRange();
  // Detects overflow of this code's own edge range, not an invalid input, and
  // selects the rescaled measure.
  if (range === Infinity) {
    let maximum: number = 0;
    for (const vertex of [a, b, c])
      for (let axis: number = 0; axis < 3; ++axis)
        maximum = Math.max(maximum, Math.abs(positions[3 * vertex + axis]!));
    const divisor: number = 2 ** Math.min(1023, Math.floor(Math.log2(maximum)));
    for (let axis: number = 0; axis < 3; ++axis) {
      const origin: number = positions[3 * a + axis]! / divisor;
      ab[axis] = positions[3 * b + axis]! / divisor - origin;
      ac[axis] = positions[3 * c + axis]! / divisor - origin;
    }
    range = edgeRange();
  }
  if (
    range > 0 &&
    (range < MINIMUM_ASPECT_EDGE || range > MAXIMUM_ASPECT_EDGE)
  ) {
    const divisor: number = 2 ** Math.min(1023, Math.floor(Math.log2(range)));
    for (let axis: number = 0; axis < 3; ++axis) {
      ab[axis]! /= divisor;
      ac[axis]! /= divisor;
    }
  }

  /*
   * Squared length of the longest of the three edges, the third being `ac -
   * ab`.
   */
  const longest: number = Math.max(
    ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2,
    ac[0] ** 2 + ac[1] ** 2 + ac[2] ** 2,
    (ac[0] - ab[0]) ** 2 + (ac[1] - ab[1]) ** 2 + (ac[2] - ab[2]) ** 2,
  );

  /*
   * Twice the area: the length of `ab x ac`.
   */
  const twiceArea: number = Math.hypot(
    ab[1] * ac[2] - ab[2] * ac[1],
    ab[2] * ac[0] - ab[0] * ac[2],
    ab[0] * ac[1] - ab[1] * ac[0],
  );
  return twiceArea === 0 ? Infinity : longest / twiceArea;
}

/*
 * The defect class of an edge from its incidence, or null when it is sound.
 * Parameter uses: Triangles using the edge, at least one.
 * Parameter forward: How many of them traverse it from the lower welded id to the
 * higher.
 * Returns: `open` for one use, `non-manifold` for more than two, `inconsistent`
 * for two in the same direction, null for two in opposite directions.
 */
function edgeKindOf(
  uses: number,
  forward: number,
): IAutoMovieMeshDefect.Kind | null {
  if (uses === 1) return "open";
  if (uses > 2) return "non-manifold";
  return forward === 1 ? null : "inconsistent";
}

/*
 * One mesh part in the model frame with its box.
 */
interface IPlacedPart {
  /*
   * Part id.
   */
  id: string;

  /*
   * The part's mesh with positions in the model frame.
   */
  mesh: IAutoMovieMesh;

  /*
   * Componentwise minimum of the placed positions.
   */
  low: number[];

  /*
   * Componentwise maximum of the placed positions.
   */
  high: number[];
}

/*
 * The componentwise extrema of a mesh's positions.
 */
function bounds(mesh: IAutoMovieMesh): IBoundsResult {
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let at: number = 0; at < mesh.positions.length; at += 3)
    for (let axis: number = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis]!, mesh.positions[at + axis]!);
      high[axis] = Math.max(high[axis]!, mesh.positions[at + axis]!);
    }
  return { low, high };
}

interface IBoundsResult {
  low: number[];
  high: number[];
}

interface ISeparateMeshSequenceInterval {
  minimum: number;
  maximum: number;
}

/*
 * The unit normal of a face, taken at its first corner whose two edges span a
 * cross product longer than `FACE_EPSILON`.
 *
 * Every corner of a convex face yields the same direction, so skipping a
 * straight corner, whose edges are parallel, changes nothing for a face that
 * has none and keeps a straight first corner from supplying a zero normal. A
 * face whose every corner is straight encloses no area and is refused.
 */
function faceNormal(
  corners: readonly IAutoMovieVector3[],
  face: number,
): IAutoMovieVector3 {
  for (let index: number = 0; index < corners.length; ++index) {
    const current: IAutoMovieVector3 = corners[index]!;
    const spans: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      AutoMovieEngineVector3.subtract(
        corners[(index + 1) % corners.length]!,
        current,
      ),
      AutoMovieEngineVector3.subtract(
        corners[(index + corners.length - 1) % corners.length]!,
        current,
      ),
    );
    if (AutoMovieEngineVector3.length(spans) > FACE_EPSILON)
      return AutoMovieEngineVector3.normalize(spans);
  }
  throw new Error(`polyhedron face[${face}] encloses no area`);
}

/*
 * The in-plane metre frame one planar face measures its texture coordinates in,
 * decided by the face's normal and nothing else.
 *
 * Both branches return an orthonormal pair with `u x v === normal`, so a metre
 * on the face is a unit in the atlas whichever way the face points and the
 * image is never mirrored by the frame alone.
 *
 * An upright face takes world up projected into its plane as V, which is what
 * makes coursing continue around a corner: two faces meeting at a vertical edge
 * share the same V function of position even though their planes differ. A
 * level face has no up to project, so it falls back to world +X as U, and the
 * cross product then carries a floor and a ceiling to mirrored V, which keeps
 * each of them reading the right way round from its own side.
 *
 * The switch is drawn where the projection stops being conditioned rather than
 * where a face stops looking level: at the limit the residual up-component is
 * still 1.4 mm per metre, which normalizes without loss, so a steep roof and a
 * barely-tilted soffit both stay on the upright rule and only a face level to
 * within a twelfth of a degree leaves it. That switch is itself a declared
 * orientation seam: faces on opposite sides of it do not claim grain continuity
 * merely because their normals are close.
 */
function surfaceUvFrame(normal: IAutoMovieVector3): ISurfaceUvFrameResult {
  if (Math.abs(normal.y) < LEVEL_FACE_LIMIT) {
    const v: IAutoMovieVector3 = inPlaneAxis({ x: 0, y: 1, z: 0 }, normal);
    return { u: AutoMovieEngineVector3.cross(v, normal), v };
  }
  const u: IAutoMovieVector3 = inPlaneAxis({ x: 1, y: 0, z: 0 }, normal);
  return { u, v: AutoMovieEngineVector3.cross(normal, u) };
}

/*
 * One world axis projected into a plane and renormalized.
 */
function inPlaneAxis(
  axis: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      axis,
      AutoMovieEngineVector3.scale(
        normal,
        AutoMovieEngineVector3.dot(axis, normal),
      ),
    ),
  );
}

interface IBuildPolyhedronFrame {
  u: IAutoMovieVector3;
  v: IAutoMovieVector3;
}

interface ISurfaceUvFrameResult {
  u: IAutoMovieVector3;
  v: IAutoMovieVector3;
}

/*
 * The profile's corners counter-clockwise, refused unless it is its own hull.
 */
function profileHull(
  profile: readonly IAutoMovieProfilePoint[],
): IAutoMovieProfilePoint[] {
  const hull: IAutoMovieProfilePoint[] = AutoMovieEngineMath.prepareConvexHull2D()(
    profile.map(
      (point: IAutoMovieProfilePoint): IAutoMovieVector3 => ({
        x: point.x,
        y: 0,
        z: point.y,
      }),
    ),
  ).map(
    (point: IAutoMovieVector3): IAutoMovieProfilePoint => ({
      x: point.x,
      y: point.z,
    }),
  );
  if (hull.length < 3)
    throw new Error("profile needs at least three non-collinear points");
  if (hull.length !== profile.length)
    throw new Error("profile must be convex and contain no interior points");
  return hull;
}

/* Sum the actual origin tetrahedra when the direct intermediate overflows. */
function exactSignedVolume(
  positions: readonly number[],
  indices: readonly number[],
): number {
  let sum: bigint = 0n;
  for (let index: number = 0; index < indices.length; index += 3) {
    const a: number = 3 * indices[index]!,
      b: number = 3 * indices[index + 1]!,
      c: number = 3 * indices[index + 2]!;
    const coordinates = [
      positions[a]!,
      positions[a + 1]!,
      positions[a + 2]!,
      positions[b]!,
      positions[b + 1]!,
      positions[b + 2]!,
      positions[c]!,
      positions[c + 1]!,
      positions[c + 2]!,
    ].map(AutoMovieEngineMath.decomposeFiniteBinary64);
    for (const [i, j, k, sign] of DETERMINANT_PRODUCTS) {
      const u = coordinates[i]!,
        v = coordinates[j]!,
        w = coordinates[k]!;
      const product: bigint = u.significand * v.significand * w.significand;
      if (product !== 0n)
        sum +=
          sign *
          (product <<
            BigInt(u.exponent + v.exponent + w.exponent - PRODUCT_GRID));
    }
  }
  if (sum === 0n) return 0;
  const magnitude: bigint = sum < 0n ? -sum : sum;
  const shift: number = Math.max(
    -1074 - PRODUCT_GRID,
    (magnitude / 6n).toString(2).length - 53,
  );
  const denominator: bigint = 6n << BigInt(shift);
  let leading: bigint = magnitude / denominator;
  const twiceRemainder: bigint = 2n * (magnitude % denominator);
  if (
    twiceRemainder > denominator ||
    (twiceRemainder === denominator && leading % 2n !== 0n)
  )
    leading++;
  return (sum < 0n ? -1 : 1) * Number(leading) * 2 ** (PRODUCT_GRID + shift);
}

/*
 * One undirected welded edge: its lower and higher vertex identities, the
 * triangles using it in ordinal order, and whether each of them traverses it
 * from low to high.
 */
interface MeasureMeshPiecesIEdge {
  /*
   * The lower welded vertex identity.
   */
  low: number;

  /*
   * The higher welded vertex identity.
   */
  high: number;

  /*
   * The triangles using the edge, in ordinal order.
   */
  uses: number[];

  /*
   * Per use, whether that triangle traverses the edge from low to high.
   */
  forward: boolean[];
}

/*
 * One vertex of a piece: its piece-local number and the fan of its first slot.
 */
interface IVertexTally {
  /*
   * The vertex's number within its piece, in first-use order.
   */
  local: number;

  /*
   * The fan root of the corner slot that first used the vertex.
   */
  fan: number;
}

/*
 * What one piece gathers before it is summarized: its first ordinal, its
 * triangles in ordinal order, its vertices, its edges, and whether some vertex
 * carries more than one fan.
 */
interface IPieceTally {
  /*
   * The piece's lowest triangle ordinal.
   */
  firstTriangle: number;

  /*
   * The piece's triangles, in ordinal order.
   */
  triangles: number[];

  /*
   * The piece's vertices, by welded identity.
   */
  vertices: Map<number, IVertexTally>;

  /*
   * The piece's undirected edges.
   */
  edges: MeasureMeshPiecesIEdge[];

  /*
   * Whether some vertex's triangles in the piece form more than one fan.
   */
  fanless: boolean;
}

/*
 * The record of one gathered piece.
 */
function summarize(tally: IPieceTally): IAutoMovieMeshPiece {
  // Boundary loops are the components of the edges one triangle uses.
  const loops: UnionFind = new UnionFind(tally.vertices.size);
  const rims: Set<number> = new Set();
  let manifold: boolean = !tally.fanless;
  let consistentlyWound: boolean = true;
  for (const edge of tally.edges) {
    if (edge.uses.length > 2) manifold = false;
    if (
      edge.uses.length > 1 &&
      edge.forward.filter(Boolean).length * 2 !== edge.uses.length
    )
      consistentlyWound = false;
    if (edge.uses.length !== 1) continue;
    const low: number = tally.vertices.get(edge.low)!.local;
    const high: number = tally.vertices.get(edge.high)!.local;
    loops.join(low, high);
    rims.add(low).add(high);
  }
  const boundaryLoops: number = new Set(
    [...rims].map((vertex: number): number => loops.find(vertex)),
  ).size;
  const euler: number =
    tally.vertices.size - tally.edges.length + tally.triangles.length;
  const orientable: boolean | null = manifold ? orientableOf(tally) : null;
  return {
    firstTriangle: tally.firstTriangle,
    vertices: tally.vertices.size,
    edges: tally.edges.length,
    faces: tally.triangles.length,
    boundaryLoops,
    euler,
    manifold,
    orientable,
    consistentlyWound,
    genus: orientable === true ? (2 - euler - boundaryLoops) / 2 : null,
  };
}

/**
 * Walk the oriented one-use edges of a consistently wound manifold piece.
 * Each boundary vertex has one successor under these premises. The source
 * corner on that outgoing edge names the vertex even at an attribute seam.
 *
 * Positions are absent from the walk. The prepared cycles can read deformed
 * vertices without letting new spatial contacts change material identity.
 *
 * References: PositionBasedDynamics `IndexedFaceMesh::buildNeighbors`,
 * aa62c44f0d43956452e1f960a40333ec2d6d3ea5, and Geometry Central's
 * boundary loop traversal, https://geometry-central.net/surface/surface_mesh/boundaries/.
 */
function measureMeshPieceBoundaryCycles(
  edges: readonly MeasureMeshPiecesIEdge[],
  source: (triangle: number, vertex: number) => number,
): number[][] {
  const outgoing: Map<number, MeasureMeshPiecesIEdge> = new Map();
  for (const edge of edges)
    if (edge.uses.length === 1)
      outgoing.set(edge.forward[0] ? edge.low : edge.high, edge);

  const cycles: number[][] = [];
  for (const start of outgoing.keys()) {
    const cycle: number[] = [];
    let vertex: number = start;
    do {
      const edge: MeasureMeshPiecesIEdge = outgoing.get(vertex)!;
      outgoing.delete(vertex);
      cycle.push(source(edge.uses[0]!, vertex));
      vertex = edge.forward[0] ? edge.high : edge.low;
    } while (vertex !== start);
    cycles.push(cycle);
  }
  return cycles;
}

/*
 * Whether a manifold piece's triangles can be flipped so every two-triangle
 * edge is traversed oppositely: a breadth-first two-colouring in which a
 * triangle keeps its neighbour's flip across an edge they traverse oppositely
 * and takes the other flip across one they traverse alike.
 */
function orientableOf(tally: IPieceTally): boolean {
  const neighbours: Map<number, INeighbour[]> = new Map();
  function link(here: number, other: number, alike: boolean): void {
    const list: INeighbour[] = neighbours.get(here) ?? [];
    list.push({ other, alike });
    neighbours.set(here, list);
  }
  for (const edge of tally.edges) {
    if (edge.uses.length !== 2) continue;
    const alike: boolean = edge.forward[0] === edge.forward[1];
    link(edge.uses[0]!, edge.uses[1]!, alike);
    link(edge.uses[1]!, edge.uses[0]!, alike);
  }
  const flip: Map<number, boolean> = new Map([[tally.firstTriangle, false]]);
  const queue: number[] = [tally.firstTriangle];
  for (let head: number = 0; head < queue.length; ++head) {
    const triangle: number = queue[head]!;
    const flipped: boolean = flip.get(triangle) === true;
    for (const { other, alike } of neighbours.get(triangle) ?? []) {
      const wanted: boolean = flipped !== alike;
      const known: boolean | undefined = flip.get(other);
      if (known === undefined) {
        flip.set(other, wanted);
        queue.push(other);
      } else if (known !== wanted) return false;
    }
  }
  return true;
}

/*
 * A triangle across a two-triangle edge, and whether both traverse that edge
 * the same way.
 */
interface INeighbour {
  /*
   * The neighbouring triangle's ordinal.
   */
  other: number;

  /*
   * Whether both triangles traverse the shared edge the same way.
   */
  alike: boolean;
}

/*
 * A disjoint-set forest over `[0, size)` with path halving, which the piece,
 * fan and loop partitions each use.
 */
class UnionFind {
  /*
   * Each element's parent; a root is its own parent.
   */
  private readonly parent: number[];

  /*
   * Parameter size: How many elements the forest holds.
   */
  public constructor(size: number) {
    this.parent = Array.from(
      { length: size },
      (_: unknown, at: number): number => at,
    );
  }

  /*
   * The root of an element's set.
   */
  public find(at: number): number {
    while (this.parent[at] !== at) {
      this.parent[at] = this.parent[this.parent[at]!]!;
      at = this.parent[at]!;
    }
    return at;
  }

  /*
   * Merge the sets of two elements.
   */
  public join(a: number, b: number): void {
    this.parent[this.find(a)] = this.find(b);
  }
}

/*
 * The cage's UVs and corner UV indices, or both `null`, after their checks.
 */
function admitUvs(
  cage: IAutoMovieSubdivisionCage,
  faceVertices: readonly number[],
): IAdmitUvsResult {
  if (cage.uvs === undefined && cage.uvFaces === undefined)
    return { uvs: null, cornerUvs: null };
  if (cage.uvs === undefined || cage.uvFaces === undefined)
    throw new Error("subdivision cage uvs and uvFaces must be given together");
  const uvs: number[] = cage.uvs.slice();
  if (uvs.length % 2 !== 0)
    throw new Error("subdivision cage uvs must hold u, v pairs");
  const uvCount: number = uvs.length / 2;
  if (cage.uvFaces.length !== cage.faces.length)
    throw new Error("subdivision cage uvFaces must hold one row per face");
  const cornerUvs: number[] = [];
  for (const [f, row] of cage.uvFaces.entries()) {
    if (row.length !== cage.faces[f]!.length)
      throw new Error(
        `subdivision cage uvFaces[${f}] must name one UV per corner`,
      );
    for (const [k, t] of row.entries()) {
      if (t < 0 || t >= uvCount)
        throw new Error(
          `subdivision cage uvFaces[${f}][${k}] must index a cage UV`,
        );
      cornerUvs.push(t);
    }
  }
  const owners: number[] = new Array<number>(uvCount).fill(-1);
  cornerUvs.forEach((t: number, c: number): void => {
    if (owners[t] !== -1 && owners[t] !== faceVertices[c])
      throw new Error(
        `subdivision cage uv ${t} is used by vertices ${owners[t]} and ${faceVertices[c]}`,
      );
    owners[t] = faceVertices[c]!;
  });
  owners.forEach((owner: number, t: number): void => {
    if (owner === -1)
      throw new Error(`subdivision cage uv ${t} is used by no face corner`);
  });
  return { uvs, cornerUvs };
}

interface IAdmitUvsResult {
  uvs: number[] | null;
  cornerUvs: number[] | null;
}

/*
 * Append one outward face of an axis-aligned cell, wound counter-clockwise seen
 * from outside.
 *
 * The two in-plane axes are taken in the cyclic order after the face's own
 * axis, so the corner cycle's right-hand normal is the face's outward normal by
 * construction rather than by a corner table kept in step with it.
 *
 * Borrow the admitted cell extremes and append four corners/normals plus two
 * triangles to the caller's tessellation. Constant per-face scratch arrays are
 * released immediately; only appended buffers survive, with no cached face or
 * wall-specific case.
 */
function pushCellFace(
  target: IAutoMovieTessellation,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  axis: 0 | 1 | 2,
  outward: 1 | -1,
): void {
  const u: number = (axis + 1) % 3;
  const v: number = (axis + 2) % 3;
  const plane: number = outward === 1 ? max[axis] : min[axis];
  const corners: ReadonlyArray<readonly [number, number]> =
    outward === 1
      ? [
          [min[u]!, min[v]!],
          [max[u]!, min[v]!],
          [max[u]!, max[v]!],
          [min[u]!, max[v]!],
        ]
      : [
          [min[u]!, min[v]!],
          [min[u]!, max[v]!],
          [max[u]!, max[v]!],
          [max[u]!, min[v]!],
        ];
  const normal: number[] = [0, 0, 0];
  normal[axis] = outward;
  const base: number = target.positions.length / 3;
  for (const [alongU, alongV] of corners) {
    const point: number[] = [0, 0, 0];
    point[axis] = plane;
    point[u] = alongU;
    point[v] = alongV;
    target.positions.push(point[0]!, point[1]!, point[2]!);
    target.normals.push(normal[0]!, normal[1]!, normal[2]!);
  }
  target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/*
 * Sort the wall ends and authored opening edges numerically after exact Set
 * deduplication. Admitted edges are the premise; no tolerance weld or
 * coordinate repair changes them. O(E log E) time/O(E) new list storage returns
 * to the wall call without retained state.
 */
function sortedCuts(extent: number, edges: readonly number[]): number[] {
  return [...new Set([0, extent, ...edges])].sort(
    (a: number, b: number): number => a - b,
  );
}

interface IWallOpeningBounds {
  id: string;
  x: number;
  y: number;
  maxX: number;
  maxY: number;
}

/* Edge contact is allowed. Corner pinches are checked on the wall lattice. */
function buildWallOverlaps(
  left: IWallOpeningBounds,
  right: IWallOpeningBounds,
): boolean {
  return (
    left.x < right.maxX &&
    left.maxX > right.x &&
    left.y < right.maxY &&
    left.maxY > right.y
  );
}

/*
 * Every part realized, placed in the model frame and concatenated into one
 * mesh.
 */
function merged(model: IAutoMovieModel): IAutoMovieMesh {
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    AutoMovieEngineModel.partMatrices(model);
  const positions: number[] = [];
  const indices: number[] = [];
  for (const part of model.parts) {
    const label: string = `form part "${part.id}"`;
    const mesh: IAutoMovieMesh = placeModelPartMesh(
      AutoMovieEngineGeometry.realizeGeometry(part.geometry).mesh,
      matrices.get(part) ?? null,
      label,
    );
    const base: number = positions.length / 3;
    for (const value of mesh.positions) positions.push(value);
    for (const index of AutoMovieEngineGeometry.triangleIndicesOf(mesh, label))
      indices.push(base + index);
  }
  return { positions, indices, normals: null, uvs: null, skin: null };
}

/*
 * Every vertex of a mesh as a point, the mutants' input.
 */
function pointsOf(mesh: IAutoMovieMesh): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (let at: number = 0; at < mesh.positions.length; at += 3)
    points.push({
      x: mesh.positions[at]!,
      y: mesh.positions[at + 1]!,
      z: mesh.positions[at + 2]!,
    });
  return points;
}

/*
 * The closed outward axis-aligned box of a point set, 12 triangles.
 */
function boxOf(points: readonly IAutoMovieVector3[]): IAutoMovieMesh {
  const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const high: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const point of points)
    for (const axis of CHECK_FORM_EXPECTATION_AXES) {
      low[axis] = Math.min(low[axis], point[axis]);
      high[axis] = Math.max(high[axis], point[axis]);
    }
  const positions: number[] = [];
  for (let corner: number = 0; corner < 8; ++corner)
    positions.push(
      corner & 1 ? high.x : low.x,
      corner & 2 ? high.y : low.y,
      corner & 4 ? high.z : low.z,
    );

  // Corner i takes the high X for bit 0, Y for bit 1 and Z for bit 2; each
  // face is listed counter-clockwise seen from outside.
  const indices: number[] = [];
  for (const [a, b, c, d] of BOX_FACES) indices.push(a, b, c, a, c, d);
  return { positions, indices, normals: null, uvs: null, skin: null };
}

/*
 * The findings of every given shape field on one subject's mesh, in field
 * order.
 */
function checkFormExpectationShape(
  subject: IAutoMovieFormCheck.Subject,
  mesh: IAutoMovieMesh,
  expectation: IAutoMovieFormExpectation,
): IAutoMovieFormCheck.IFinding[] {
  const findings: IAutoMovieFormCheck.IFinding[] = [];
  if (expectation.size !== undefined) {
    const extents: number[] = [0, 1, 2].map((axis: number): number => {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let at: number = axis; at < mesh.positions.length; at += 3) {
        low = Math.min(low, mesh.positions[at]!);
        high = Math.max(high, mesh.positions[at]!);
      }
      return high - low;
    });
    CHECK_FORM_EXPECTATION_AXES.forEach((axis: "x" | "y" | "z", at: number): void => {
      const expected: IAutoMovieFormExpectation.IRange | undefined =
        expectation.size![axis];
      const measured: number = extents[at]!;
      if (
        expected !== undefined &&
        (measured < expected.min || measured > expected.max)
      )
        findings.push({ field: "size", subject, axis, measured, expected });
    });
  }

  if (expectation.pieces !== undefined || expectation.genera !== undefined) {
    const pieces: IAutoMovieMeshPiece[] = AutoMovieEngineGeometry.measureMeshPieces(
      mesh,
    );
    if (
      expectation.pieces !== undefined &&
      pieces.length !== expectation.pieces
    )
      findings.push({
        field: "pieces",
        subject,
        measured: pieces.length,
        expected: expectation.pieces,
      });
    if (expectation.genera !== undefined) {
      const measured: (number | null)[] = pieces
        .map((piece: IAutoMovieMeshPiece): number | null => piece.genus)
        .sort(ascending);
      const expected: number[] = [...expectation.genera].sort(ascending);
      if (
        measured.length !== expected.length ||
        measured.some(
          (genus: number | null, at: number): boolean => genus !== expected[at],
        )
      )
        findings.push({
          field: "genera",
          subject,
          measured,
          expected: expectation.genera,
        });
    }
  }

  if (expectation.solid !== undefined || expectation.empty !== undefined) {
    const winding: (point: readonly number[]) => IAutoMovieMeshWinding =
      AutoMovieEngineGeometry.createMeshWindingQuery(mesh);
    for (const field of ["solid", "empty"] as const)
      (expectation[field] ?? []).forEach(
        (point: IAutoMovieVector3, index: number): void => {
          const measured: IAutoMovieMeshWinding = winding([
            point.x,
            point.y,
            point.z,
          ]);
          const held: boolean =
            field === "solid"
              ? measured.inside
              : !measured.inside && !measured.surface;
          if (!held)
            findings.push({
              field,
              subject,
              index,
              point: { ...point },
              measured,
            });
        },
      );
  }
  return findings;
}

/*
 * Ascending order with nulls last.
 */
function ascending(a: number | null, b: number | null): number {
  return a === null ? (b === null ? 0 : 1) : b === null ? -1 : a - b;
}

/*
 * The findings of the expected pairs against the form's contact report.
 */
function pairs(
  model: IAutoMovieModel,
  expected: readonly IAutoMovieFormExpectation.IPair[],
  contact: number,
): IAutoMovieFormCheck.IFinding[] {
  const report: IAutoMovieModelContact[] = AutoMovieEngineGeometry.measureModelContacts(
    model,
    {
      contact,
    },
  );
  const findings: IAutoMovieFormCheck.IFinding[] = [];
  for (const pair of expected) {
    // The report holds every unordered pair of distinct parts, and admission
    // has checked that the pair names two distinct parts of the model.
    const measured: IAutoMovieModelContact = report.find(
      (entry: IAutoMovieModelContact): boolean =>
        (entry.part === pair.part && entry.other === pair.other) ||
        (entry.part === pair.other && entry.other === pair.part),
    )!;
    if (
      measured.relation !== pair.relation ||
      (pair.gap !== undefined &&
        (measured.gap < pair.gap.min || measured.gap > pair.gap.max))
    )
      findings.push({
        field: "pairs",
        subject: "form",
        expected: pair,
        measured,
      });
  }
  return findings;
}

/*
 * Whether the point lies on the triangle whose corners, seen from the point,
 * are `u`, `v` and `w`, edges and corners included.
 *
 * The plane test bounds the point's offset times the doubled area, and each
 * edge test the signed doubled area of the point and that edge times the
 * triangle's doubled area, all by one slack of `SURFACE_EPSILON` times the
 * doubled area, the test `builtSpaceContainsPoint` has always applied.
 */
function onTriangle(
  ux: number,
  uy: number,
  uz: number,
  vx: number,
  vy: number,
  vz: number,
  wx: number,
  wy: number,
  wz: number,
  nx: number,
  ny: number,
  nz: number,
  slack: number,
): boolean {
  // The point minus corner a is -u, so its offset along the normal is -u.n.
  if (Math.abs(ux * nx + uy * ny + uz * nz) > slack) return false;
  return (
    edgeSide(ux, uy, uz, vx, vy, vz, nx, ny, nz) >= -slack &&
    edgeSide(vx, vy, vz, wx, wy, wz, nx, ny, nz) >= -slack &&
    edgeSide(wx, wy, wz, ux, uy, uz, nx, ny, nz) >= -slack
  );
}

/*
 * The side of the point on the directed edge from corner `s` to corner `e`,
 * both seen from the point: ((e - s) x (p - s)) . n, which is (e - s) x (-s)
 * dotted with the normal, positive inside a counter-clockwise triangle. Subtract
 * the translated corners to preserve their binary64 rounding at the query point.
 */
function edgeSide(
  sx: number,
  sy: number,
  sz: number,
  ex: number,
  ey: number,
  ez: number,
  nx: number,
  ny: number,
  nz: number,
): number {
  const dx: number = ex - sx;
  const dy: number = ey - sy;
  const dz: number = ez - sz;
  return (
    (dy * -sz - dz * -sy) * nx +
    (dz * -sx - dx * -sz) * ny +
    (dx * -sy - dy * -sx) * nz
  );
}

interface ILimitSubdivisionLevelLimit {
  position: number[];
  normals: number[][];
  sectors: number[];
}

/*
 * The smooth limit position and an unnormalized normal of a ring, by the masks
 * of Halstead, Kass and DeRose (1993).
 */
function smoothLimit(ring: IAutoMovieSubdivisionRing): ISmoothLimitResult {
  const n: number = ring.sharpness.length;
  const square: number = n * n;
  const denominator: number = n * (n + 5);
  const position: number[] = ring.centre.map((x: number): number => square * x);
  const along: number[] = [0, 0, 0];
  const across: number[] = [0, 0, 0];
  const theta: number = (2 * Math.PI) / n;
  const cosTheta: number = Math.cos(theta);
  const scale: number =
    1 + cosTheta + Math.cos(theta / 2) * Math.sqrt(2 * (9 + cosTheta));
  let cosine: number = 1;
  let sine: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const e: number[] = limitSubdivisionRingPoint(ring.edges, i);
    const d: number[] = limitSubdivisionRingPoint(ring.diagonals, i);
    const next: number = theta * (i + 1);
    const nextCosine: number = Math.cos(next);
    const nextSine: number = Math.sin(next);
    const edgeAlong: number = scale * cosine;
    const edgeAcross: number = scale * sine;
    const faceAlong: number = cosine + nextCosine;
    const faceAcross: number = sine + nextSine;
    for (let axis: number = 0; axis < 3; ++axis) {
      position[axis]! += 4 * e[axis]! + d[axis]!;
      along[axis]! += edgeAlong * e[axis]! + faceAlong * d[axis]!;
      across[axis]! += edgeAcross * e[axis]! + faceAcross * d[axis]!;
    }
    cosine = nextCosine;
    sine = nextSine;
  }
  return {
    position: position.map((x: number): number => x / denominator),
    normal: limitSubdivisionRingCross(along, across),
  };
}

/*
 * Point `i` of a packed ring array, wrapping around the ring's edge count.
 */
function limitSubdivisionRingPoint(packed: readonly number[], i: number): number[] {
  const count: number = packed.length / 3;
  const at: number = i % count;
  return packed.slice(at * 3, at * 3 + 3);
}

/*
 * The crease cross tangent over the sector from edge `lead` to edge `trail`,
 * pointing into the sector: OpenSubdiv's average of the two crease edges for
 * one face, and Biermann, Levin and Zorin's mask for more.
 */
function crossTangent(
  ring: IAutoMovieSubdivisionRing,
  lead: number,
  trail: number,
): number[] {
  const faces: number = trail - lead;
  const centre: number[] = ring.centre;
  const first: number[] = limitSubdivisionRingPoint(ring.edges, lead);
  const last: number[] = limitSubdivisionRingPoint(ring.edges, trail);
  if (faces === 1)
    return centre.map(
      (x: number, axis: number): number => (first[axis]! + last[axis]!) / 2 - x,
    );
  const theta: number = Math.PI / faces;
  const r: number = (1 + Math.cos(theta)) / Math.sin(theta);
  const tangent: number[] = centre.map(
    (x: number, axis: number): number =>
      4 * r * (Math.cos(theta) - 1) * x -
      r * (1 + 2 * Math.cos(theta)) * (first[axis]! + last[axis]!),
  );
  for (let i: number = 0; i < faces; ++i) {
    const weight: number = Math.sin(i * theta) + Math.sin((i + 1) * theta);
    add(
      tangent,
      limitSubdivisionRingPoint(ring.diagonals, lead + i).map(
        (x: number): number => weight * x,
      ),
    );
    if (i > 0)
      add(
        tangent,
        limitSubdivisionRingPoint(ring.edges, lead + i).map(
          (x: number): number => 4 * Math.sin(i * theta) * x,
        ),
      );
  }
  return tangent;
}

/*
 * The sum of `(E_i - C) x (E_{i+1} - C)` over the ring quads from edge `lead`
 * to edge `trail`, a vector on the outward side of that sector.
 */
function winding(
  ring: IAutoMovieSubdivisionRing,
  lead: number,
  trail: number,
): number[] {
  const turn: number[] = [0, 0, 0];
  for (let i: number = lead; i < trail; ++i)
    add(
      turn,
      limitSubdivisionRingCross(
        AutoMovieEngineCurveMath64.sub(limitSubdivisionRingPoint(ring.edges, i), ring.centre),
        AutoMovieEngineCurveMath64.sub(limitSubdivisionRingPoint(ring.edges, i + 1), ring.centre),
      ),
    );
  return turn;
}

/*
 * The unit vector along `normal`, flipped to the side of `turn`.
 */
function oriented(
  normal: number[],
  turn: readonly number[],
  vertex: number,
): number[] {
  return limitSubdivisionRingUnit(
    limitSubdivisionRingDot(normal, turn) < 0
      ? normal.map((x: number): number => -x)
      : normal,
    vertex,
  );
}

/*
 * The faces from edge `lead` to edge `trail` of a crease ring as a boundary
 * ring of their own, which refines independently of the other side because the
 * crease rules read only the crease.
 */
function side(
  ring: IAutoMovieSubdivisionRing,
  lead: number,
  trail: number,
): IAutoMovieSubdivisionRing {
  const edges: number[] = [];
  const diagonals: number[] = [];
  const sharpness: number[] = [];
  for (let i: number = lead; i <= trail; ++i) {
    edges.push(...limitSubdivisionRingPoint(ring.edges, i));
    sharpness.push(i === lead || i === trail ? 10 : 0);
    if (i < trail) diagonals.push(...limitSubdivisionRingPoint(ring.diagonals, i));
  }
  return { centre: ring.centre.slice(), edges, diagonals, sharpness };
}

/*
 * Add `b` into `a` in place.
 */
function add(a: number[], b: readonly number[]): void {
  for (let axis: number = 0; axis < 3; ++axis) a[axis]! += b[axis]!;
}

/*
 * The cross product `a x b`.
 */
function limitSubdivisionRingCross(a: readonly number[], b: readonly number[]): number[] {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}

/*
 * The dot product.
 */
function limitSubdivisionRingDot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

/*
 * The Euclidean length.
 */
function length(a: readonly number[]): number {
  return Math.hypot(a[0]!, a[1]!, a[2]!);
}

/*
 * The unit vector along `a`, refusing a vanishing one.
 */
function limitSubdivisionRingUnit(a: readonly number[], vertex: number): number[] {
  const size: number = length(a);
  if (size <= 0)
    throw new Error(
      `subdivision limit normal at vertex ${vertex} is undefined`,
    );
  return a.map((x: number): number => x / size);
}

interface ILimitSubdivisionRingSmooth {
  position: number[];
  normal: number[];
}

interface ILimitSubdivisionRingBasis {
  limit: number[];
  tangents: number[][];
}

interface ISmoothLimitResult {
  position: number[];
  normal: number[];
}

interface ILimitSubdivisionRingBasisShape {
  limit: number[];
  tangents: number[][];
}

/*
 * One part in the model frame with what every pair reads of it: its box, its
 * triangle centroids and areas, its whole area, its surface prepared for the
 * gap, and its winding query, built on first use and kept for the part's other
 * pairs.
 */
interface MeasureModelContactsIPlacedPart {
  /*
   * The part's id.
   */
  id: string;

  /*
   * The part's mesh in the model frame.
   */
  mesh: IAutoMovieMesh;

  /*
   * The least corner of the part's box, metres in the model frame.
   */
  low: number[];

  /*
   * The greatest corner of the part's box, metres in the model frame.
   */
  high: number[];

  /*
   * Each triangle's centroid, in triangle order.
   */
  centroids: number[][];

  /*
   * Each triangle's area, square metres, in triangle order.
   */
  areas: number[];

  /*
   * The sum of `areas`, summed in triangle order.
   */
  area: number;

  /*
   * The surface prepared for `measureMeshGap`.
   */
  surface: measureMeshGap.ISurface;

  /*
   * The part's winding query, built on its first call and then reused.
   */
  winding: (point: readonly number[]) => IAutoMovieMeshWinding;
}

/*
 * Survey one placed part, refusing it, by name, when it has no triangle.
 */
function surveyed(
  id: string,
  label: string,
  mesh: IAutoMovieMesh,
): MeasureModelContactsIPlacedPart {
  const indices: number[] = AutoMovieEngineGeometry.triangleIndicesOf(
    mesh,
    label,
  );
  if (indices.length === 0) throw new Error(`${label} has no triangle`);
  const p: number[] = mesh.positions;
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let at: number = 0; at < p.length; at += 3)
    for (let axis: number = 0; axis < 3; ++axis) {
      low[axis] = Math.min(low[axis]!, p[at + axis]!);
      high[axis] = Math.max(high[axis]!, p[at + axis]!);
    }
  const centroids: number[][] = [];
  const areas: number[] = [];
  let area: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const a: number = indices[at]! * 3;
    const b: number = indices[at + 1]! * 3;
    const c: number = indices[at + 2]! * 3;
    centroids.push(
      [0, 1, 2].map(
        (axis: number): number =>
          (p[a + axis]! + p[b + axis]! + p[c + axis]!) / 3,
      ),
    );
    const ab: number[] = [0, 1, 2].map(
      (axis: number): number => p[b + axis]! - p[a + axis]!,
    );
    const ac: number[] = [0, 1, 2].map(
      (axis: number): number => p[c + axis]! - p[a + axis]!,
    );
    const size: number =
      Math.hypot(
        ab[1]! * ac[2]! - ab[2]! * ac[1]!,
        ab[2]! * ac[0]! - ab[0]! * ac[2]!,
        ab[0]! * ac[1]! - ab[1]! * ac[0]!,
      ) / 2;
    areas.push(size);
    area += size;
  }
  const query: (point: readonly number[]) => IAutoMovieMeshWinding =
    AutoMovieEngineGeometry.createMeshWindingQuery(mesh);
  return {
    id,
    mesh,
    low,
    high,
    centroids,
    areas,
    area,
    surface: measureMeshGap.surface(mesh, label),
    winding: query,
  };
}

/*
 * The share of `part`'s area whose triangle centroids `other` holds inside, in
 * [0, 1]. Inside and whole areas are summed in the same triangle order, so a
 * part every centroid of which is inside gives exactly 1. A part without area
 * has no share inside anything and gives 0.
 *
 * A centroid far from `other` is decided without its winding query by an exact
 * bound. A triangle of area `a` whose every point lies at least `d` from the
 * centroid subtends a solid angle of at most `a / d^2`, so a centroid at least
 * `D` from `other`'s box sees a winding number of at most `A / (4 pi D^2)`, `A`
 * being `other`'s whole area. Where that bound is below 0.5 the centroid cannot
 * be inside, which is the answer the query would give; the bound decides a
 * whole pair at once when it holds for the two boxes.
 */
function share(part: MeasureModelContactsIPlacedPart, other: MeasureModelContactsIPlacedPart): number {
  if (part.area === 0) return 0;

  // A winding number of 0.5 needs D^2 < A / (2 pi): beyond, no point is inside.
  const reach2: number = other.area / (2 * Math.PI);
  if (boxGap2(part.low, part.high, other.low, other.high) > reach2) return 0;
  let inside: number = 0;
  part.centroids.forEach((centroid: number[], triangle: number): void => {
    if (boxGap2(centroid, centroid, other.low, other.high) > reach2) return;
    if (other.winding(centroid).inside) inside += part.areas[triangle]!;
  });
  return inside / part.area;
}

/*
 * The squared distance between two boxes given by their least and greatest
 * corners.
 */
function boxGap2(
  low: readonly number[],
  high: readonly number[],
  otherLow: readonly number[],
  otherHigh: readonly number[],
): number {
  let total: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const apart: number = Math.max(
      0,
      low[axis]! - otherHigh[axis]!,
      otherLow[axis]! - high[axis]!,
    );
    total += apart * apart;
  }
  return total;
}

/*
 * Area-weighted vertex normals with declared seam groups pooled.
 */
function normalsOf(
  positions: readonly number[],
  indices: readonly number[],
  normalGroups: readonly (readonly number[])[],
): number[] {
  const normals: number[] = new Array<number>(positions.length).fill(0);
  for (let index: number = 0; index + 2 < indices.length; index += 3) {
    const a: number = indices[index]! * 3;
    const b: number = indices[index + 1]! * 3;
    const c: number = indices[index + 2]! * 3;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    for (const offset of [a, b, c]) {
      normals[offset] += nx;
      normals[offset + 1] += ny;
      normals[offset + 2] += nz;
    }
  }
  for (const group of normalGroups) {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const vertex of group) {
      x += normals[vertex * 3]!;
      y += normals[vertex * 3 + 1]!;
      z += normals[vertex * 3 + 2]!;
    }
    for (const vertex of group) {
      normals[vertex * 3] = x;
      normals[vertex * 3 + 1] = y;
      normals[vertex * 3 + 2] = z;
    }
  }
  for (let index: number = 0; index < normals.length; index += 3) {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: normals[index]!,
      y: normals[index + 1]!,
      z: normals[index + 2]!,
    });
    normals[index] = normal.x;
    normals[index + 1] = normal.y;
    normals[index + 2] = normal.z;
  }
  return normals;
}

/*
 * Are two orientation values strictly on opposite sides of zero?
 */
function straddles(left: number, right: number): boolean {
  return (
    Math.abs(left) > AutoMovieEnginePlanarEpsilon &&
    Math.abs(right) > AutoMovieEnginePlanarEpsilon &&
    left * right < 0
  );
}

interface IRefineSubdivisionLevelRefined {
  points: number[];
  masks: IAutoMovieSubdivisionVertexMask[];
}

interface IRefineSubdivisionLevelUvs {
  uvs: number[];
  cornerUvs: number[];
}

/*
 * Refuse a point sum of this code's own that overflowed binary64.
 */
function overflowed(value: number): void {
  if (AutoMovieEngineMath.overflowsBinary64(value))
    throw new Error("Catmull-Clark subdivision arithmetic must remain finite");
}

/*
 * The mask minus its mean, so its weights sum to zero.
 */
function zeroSum(w: readonly number[]): number[] {
  const mean: number =
    w.reduce((a: number, b: number): number => a + b, 0) / w.length;
  return w.map((x: number): number => x - mean);
}

/*
 * The dot product of two masks.
 */
function subdivisionRingEigenbasisDot(a: readonly number[], b: readonly number[]): number {
  return a.reduce(
    (sum: number, x: number, i: number): number => sum + x * b[i]!,
    0,
  );
}

/*
 * The mask scaled to unit Euclidean length.
 */
function normalise(w: readonly number[]): number[] {
  const size: number = Math.sqrt(subdivisionRingEigenbasisDot(w, w));
  return w.map((x: number): number => x / size);
}

/*
 * Number of edges with positive sharpness.
 */
function countSharp(sharpness: readonly number[]): number {
  return sharpness.reduce(
    (count: number, s: number): number => (s > 0 ? count + 1 : count),
    0,
  );
}

/*
 * Rule rank by sharp edge count: 0 smooth or dart, 1 crease, 2 corner.
 */
function rank(sharp: number): number {
  return sharp <= 1 ? 0 : sharp === 2 ? 1 : 2;
}

/*
 * The unblended mask of the rule the sharpness selects.
 */
function ruleMask(
  sharpness: readonly number[],
  faceCount: number,
  sharp: number,
): IAutoMovieSubdivisionVertexMask {
  const edges: number[] = new Array<number>(sharpness.length).fill(0);
  const faces: number[] = new Array<number>(faceCount).fill(0);
  if (sharp <= 1) {
    const n: number = sharpness.length;
    const weight: number = 1 / (n * n);
    edges.fill(weight);
    faces.fill(weight);
    return { vertex: (n - 2) / n, edges, faces };
  }
  if (sharp === 2) {
    sharpness.forEach((s: number, i: number): void => {
      if (s > 0) edges[i] = 1 / 8;
    });
    return { vertex: 3 / 4, edges, faces };
  }
  return { vertex: 1, edges, faces };
}

function box(w: number, h: number, d: number): IAutoMovieTessellation {
  const x: number = w / 2;
  const y: number = h / 2;
  const z: number = d / 2;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const faces: ReadonlyArray<[number[], number[]]> = [
    [
      [x, -y, -z, x, y, -z, x, y, z, x, -y, z],
      [1, 0, 0],
    ], // +X
    [
      [-x, -y, z, -x, y, z, -x, y, -z, -x, -y, -z],
      [-1, 0, 0],
    ], // -X
    [
      [-x, y, -z, -x, y, z, x, y, z, x, y, -z],
      [0, 1, 0],
    ], // +Y
    [
      [-x, -y, z, -x, -y, -z, x, -y, -z, x, -y, z],
      [0, -1, 0],
    ], // -Y
    [
      [-x, -y, z, x, -y, z, x, y, z, -x, y, z],
      [0, 0, 1],
    ], // +Z
    [
      [x, -y, -z, -x, -y, -z, -x, y, -z, x, y, -z],
      [0, 0, -1],
    ], // -Z
  ];
  for (const [verts, n] of faces) {
    const base: number = positions.length / 3;
    for (let i: number = 0; i < 4; ++i) {
      positions.push(verts[i * 3]!, verts[i * 3 + 1]!, verts[i * 3 + 2]!);
      normals.push(n[0]!, n[1]!, n[2]!);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { positions, normals, indices };
}

function sphere(
  radius: number,
  segments: number,
  rings: number,
  bodyHeight: number = 0,
): IAutoMovieTessellation {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const intervals: number = rings + (bodyHeight > 0 ? 1 : 0);
  const directions = circleDirections(segments);
  for (let r: number = 0; r <= intervals; ++r) {
    const latitude: number = bodyHeight > 0 && r > rings / 2 ? r - 1 : r;
    const phi: number = (latitude / rings) * Math.PI;
    const sinPhi: number = Math.sin(phi);
    const cosPhi: number = Math.cos(phi);
    const offset: number = r <= rings / 2 ? bodyHeight / 2 : -bodyHeight / 2;
    for (const [cosine, sine] of directions) {
      const nx: number = sinPhi * cosine;
      const ny: number = cosPhi;
      const nz: number = sinPhi * sine;
      normals.push(nx, ny, nz);
      positions.push(nx * radius, ny * radius + offset, nz * radius);
    }
  }
  const stride: number = segments + 1;
  // wind counter-clockwise seen from OUTSIDE (#1053), the glTF front-face
  // contract, and what a front-side renderer needs to not cull the surface
  for (let r: number = 0; r < intervals; ++r)
    for (let s: number = 0; s < segments; ++s) {
      const a: number = r * stride + s;
      const b: number = a + stride;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  return { positions, normals, indices };
}

function cylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  segments: number,
): IAutoMovieTessellation {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const halfH: number = height / 2;
  // Side ring (top then bottom). The outward normal follows the SLANT (#1143):
  // the profile line (radiusTop, +h/2) → (radiusBottom, −h/2) has the outward
  // perpendicular (height, radiusBottom − radiusTop) in the (radial, y) plane,
  // which degenerates to the horizontal ring normal at equal radii.
  const slant: number = Math.hypot(height, radiusBottom - radiusTop);
  const nRadial: number = height / slant;
  const nY: number = (radiusBottom - radiusTop) / slant;
  const directions = circleDirections(segments);
  for (const [cos, sin] of directions) {
    const nx: number = cos * nRadial;
    const nz: number = sin * nRadial;
    positions.push(cos * radiusTop, halfH, sin * radiusTop);
    normals.push(nx, nY, nz);
    positions.push(cos * radiusBottom, -halfH, sin * radiusBottom);
    normals.push(nx, nY, nz);
  }
  // counter-clockwise from outside, matching the sphere lattice (#1053)
  for (let s: number = 0; s < segments; ++s) {
    const a: number = s * 2;
    indices.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
  }
  // Cap disks close the solid (#1143): a fan per non-degenerate end, flat ±Y
  // normals, wound counter-clockwise seen from outside like everything else.
  // Without them the tube is open and a top-down framing sees through the prop.
  function cap(radius: number, y: number, up: 1 | -1): void {
    if (radius <= 0) return; // a cone's apex end is a point, not a disk
    const center: number = positions.length / 3;
    positions.push(0, y, 0);
    normals.push(0, up, 0);
    for (const [cos, sin] of directions) {
      positions.push(cos * radius, y, sin * radius);
      normals.push(0, up, 0);
    }
    for (let s: number = 0; s < segments; ++s) {
      const a: number = center + 1 + s;
      if (up === 1) indices.push(center, a + 1, a);
      else indices.push(center, a, a + 1);
    }
  }
  cap(radiusTop, halfH, 1);
  cap(radiusBottom, -halfH, -1);
  return { positions, normals, indices };
}

/* Include the seam's own represented angle at the end of the turn. */
function circleDirections(segments: number): (readonly [number, number])[] {
  const directions: (readonly [number, number])[] = [];
  for (let s: number = 0; s <= segments; ++s) {
    const theta: number = (s / segments) * Math.PI * 2;
    directions.push([Math.cos(theta), Math.sin(theta)]);
  }
  return directions;
}

/*
 * Ascending cut coordinates: the span's two ends and every lattice line
 * strictly inside it.
 */
function latticeCuts(
  min: number,
  max: number,
  origin: number,
  spacing: number,
  count: number,
): number[] {
  const values: number[] = [min, max];
  for (let index: number = 0; index < count; ++index) {
    const value: number = origin + index * spacing;
    if (value > min + CLIP_EPSILON && value < max - CLIP_EPSILON)
      values.push(value);
  }
  return [...new Set(values)].sort(
    (left: number, right: number): number => left - right,
  );
}

/*
 * Sutherland-Hodgman clip of a plan polygon against a counter-clockwise convex
 * polygon.
 */
function prepareClipConvexPlan(
  clip: readonly IAutoMovieVector3[],
): (subject: IAutoMovieVector3[]) => IAutoMovieVector3[] {
  const distances = clip.map((from, edge) => {
    const to: IAutoMovieVector3 = clip[(edge + 1) % clip.length]!;
    const dx: number = to.x - from.x;
    const dz: number = to.z - from.z;
    return (point: IAutoMovieVector3): number =>
      dx * (point.z - from.z) - dz * (point.x - from.x);
  });
  function intersection(
    previous: IAutoMovieVector3,
    current: IAutoMovieVector3,
    previousDistance: number,
    currentDistance: number,
  ): IAutoMovieVector3 {
    const progress: number =
      previousDistance / (previousDistance - currentDistance);
    return {
      x: previous.x + (current.x - previous.x) * progress,
      y: 0,
      z: previous.z + (current.z - previous.z) * progress,
    };
  }
  return (subject): IAutoMovieVector3[] => {
    let output: IAutoMovieVector3[] = subject;
    for (const distance of distances) {
      if (output.length === 0) break;
      output = clipPlanarPolygonEdge(
        output,
        distance,
        -CLIP_EPSILON,
        intersection,
      );
    }
    return output;
  };
}

/*
 * Fan each convex plan polygon, lifting every shared plan vertex once by the
 * surface's height rule.
 */
function tessellatePolygons(
  surface: IAutoMovieSurface,
  polygons: IAutoMovieVector3[][],
): IAutoMovieTessellation {
  const positions: number[] = [];
  const indices: number[] = [];
  const ground: (x: number, z: number) => number = readSurfaceGround.prepareSurfaceGround(
    surface,
  );
  const vertexByPlan: Map<string, number> = new Map();
  function vertexOf(point: IAutoMovieVector3): number {
    const key: string = `${point.x}/${point.z}`;
    const existing: number | undefined = vertexByPlan.get(key);
    if (existing !== undefined) return existing;
    const index: number = positions.length / 3;
    positions.push(point.x, ground(point.x, point.z), point.z);
    vertexByPlan.set(key, index);
    return index;
  }
  for (const polygon of polygons) {
    const vertices: number[] = polygon.map(vertexOf);
    for (let index: number = 1; index + 1 < vertices.length; ++index)
      indices.push(vertices[0]!, vertices[index + 1]!, vertices[index]!);
  }
  return { positions, normals: vertexNormals(positions, indices), indices };
}

/*
 * Normalized sum of the area-weighted normals of the triangles around each
 * vertex.
 */
function vertexNormals(positions: number[], indices: number[]): number[] {
  const normals: number[] = new Array<number>(positions.length).fill(0);
  for (let index: number = 0; index < indices.length; index += 3) {
    const a: number = indices[index]! * 3;
    const b: number = indices[index + 1]! * 3;
    const c: number = indices[index + 2]! * 3;
    const abx: number = positions[b]! - positions[a]!;
    const aby: number = positions[b + 1]! - positions[a + 1]!;
    const abz: number = positions[b + 2]! - positions[a + 2]!;
    const acx: number = positions[c]! - positions[a]!;
    const acy: number = positions[c + 1]! - positions[a + 1]!;
    const acz: number = positions[c + 2]! - positions[a + 2]!;
    const nx: number = aby * acz - abz * acy;
    const ny: number = abz * acx - abx * acz;
    const nz: number = abx * acy - aby * acx;
    for (const offset of [a, b, c]) {
      normals[offset] += nx;
      normals[offset + 1] += ny;
      normals[offset + 2] += nz;
    }
  }
  for (let index: number = 0; index < normals.length; index += 3) {
    const length: number = Math.hypot(
      normals[index]!,
      normals[index + 1]!,
      normals[index + 2]!,
    );
    normals[index] /= length;
    normals[index + 1] /= length;
    normals[index + 2] /= length;
  }
  return normals;
}

/* Keep the normal's direction when a reciprocal scale loses magnitude. */
function inverseScaleDirection(
  normal: IAutoMovieVector3,
  scale: IAutoMovieVector3,
): IAutoMovieVector3 {
  const ratios: IScaledRatio[] = (["x", "y", "z"] as const).map(
    (axis: "x" | "y" | "z"): IScaledRatio => {
      const numerator: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(normal[axis]);
      const denominator: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(scale[axis]);
      return {
        value: Number(numerator.significand) / Number(denominator.significand),
        exponent: numerator.exponent - denominator.exponent,
      };
    },
  );
  let common: number = -Infinity;
  for (const ratio of ratios)
    if (ratio.value !== 0) common = Math.max(common, ratio.exponent);
  function read({ value, exponent }: IScaledRatio): number {
    if (value === 0) return value;
    const power: number = exponent - common;
    return power < -1022
      ? value * 2 ** -1022 * 2 ** (power + 1022)
      : value * 2 ** power;
  }
  return { x: read(ratios[0]!), y: read(ratios[1]!), z: read(ratios[2]!) };
}

/*
 * One axis's normal-over-scale quotient as a significand ratio and a binary
 * exponent, so the common exponent can be chosen before rounding.
 */
interface IScaledRatio {
  value: number;
  exponent: number;
}

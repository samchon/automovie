import {
  type IAutoMovieBoundaryFace,
  type IAutoMovieBuildingUnit,
  type IAutoMovieBuiltBoundary,
  type IAutoMovieBuiltBoundaryIndex,
  type IAutoMovieBuiltConnector,
  type IAutoMovieBuiltElement,
  type IAutoMovieBuiltEnvironment,
  type IAutoMovieBuiltOpening,
  type IAutoMovieBuiltPopulation,
  type IAutoMovieBuiltSpace,
  type IAutoMovieBuiltSurface,
  type IAutoMovieCarriageValue,
  type IAutoMovieConnectorCarriage,
  type IAutoMovieConnectorGeometry,
  type IAutoMovieConnectorLanding,
  type IAutoMovieConnectorSection,
  type IAutoMovieConnectorState,
  type IAutoMovieConstraintViolation,
  type IAutoMovieConvexSpaceCell,
  type IAutoMovieDerivedArtifact,
  type IAutoMovieDesignAnalysis,
  type IAutoMovieDesignAssetCitation,
  type IAutoMovieDesignChange,
  type IAutoMovieDesignDecision,
  type IAutoMovieDesignEvidence,
  type IAutoMovieDesignIssue,
  type IAutoMovieDesignLifecycle,
  type IAutoMovieDesignLineage,
  type IAutoMovieDesignPhase,
  type IAutoMovieDesignPoint,
  type IAutoMovieDesignReference,
  type IAutoMovieDesignRevision,
  type IAutoMovieDesignScaleCandidate,
  type IAutoMovieDesignSourceFrame,
  type IAutoMovieDesignStamp,
  type IAutoMovieDesignSubject,
  type IAutoMovieDesignVariant,
  type IAutoMovieExplicitInstanceTransform,
  type IAutoMovieGeneratedAcquisition,
  type IAutoMovieInstanceSetDesign,
  type IAutoMovieMaterialAssembly,
  type IAutoMovieMaterialLayer,
  type IAutoMovieMaterialSubstance,
  type IAutoMovieMatrix4,
  type IAutoMovieModel,
  type IAutoMovieMovablePanel,
  type IAutoMovieObservedCandidate,
  type IAutoMovieObservedPrimitive,
  type IAutoMovieOpeningHardware,
  type IAutoMovieOperationState,
  type IAutoMoviePanelValue,
  type IAutoMoviePatternFaceFrame,
  type IAutoMoviePatternFacet,
  type IAutoMoviePatternFinding,
  type IAutoMoviePatternInstanceTransforms,
  type IAutoMoviePatternInstancing,
  type IAutoMoviePatternPlacement,
  type IAutoMoviePatternPoint,
  type IAutoMoviePatternTextureSheet,
  type IAutoMoviePatternTextureTransform,
  type IAutoMoviePatternTextureTransforms,
  type IAutoMoviePatternTexturing,
  type IAutoMoviePatternZoneQuantities,
  type IAutoMoviePlanarPoint,
  type IAutoMovieQuaternion,
  type IAutoMovieSpaceShell,
  type IAutoMovieSurfacePattern,
  type IAutoMovieSurfacePatternResult,
  type IAutoMovieTravelMotion,
  type IAutoMovieValidateBuiltConnectorOperation,
  type IAutoMovieValidateBuiltEnvironment,
  type IAutoMovieValidateBuiltOpeningOperation,
  type IAutoMovieValidateDesignEvidence,
  type IAutoMovieValidateDesignLineage,
  type IAutoMovieValidateDesignLineageBinding,
  type IAutoMovieValidateDesignLineageDerived,
  type IAutoMovieValidateDesignReference,
  type IAutoMovieValidateGeneratedAcquisition,
  type IAutoMovieValidateMaterialAssembly,
  type IAutoMovieValidateMaterialSubstance,
  type IAutoMovieValidation,
  type IAutoMovieVector3,
  type IAutoMovieViolationAppendItemsSink,
  type IAutoMovieViolationAppendPositiveTextSink,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieViolationAppendTextSink,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { positive } from "../internal/geometry-admission/positive";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineModelValidation } from "../validation/AutoMovieEngineModelValidation";
import { AutoMovieEngineProductionValidation } from "../validation/AutoMovieEngineProductionValidation";
import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEngineValidation } from "../validation/AutoMovieEngineValidation";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { appendGraphCycles } from "../internal/validation-shared/appendGraphCycles";
import { collectDeclaredIds } from "../internal/validation-shared/collectDeclaredIds";
import { AutoMovieEngineBuiltEnvironment } from "./AutoMovieEngineBuiltEnvironment";
import { AutoMovieEngineBuiltEnvironmentWorkflow } from "./AutoMovieEngineBuiltEnvironmentWorkflow";
import { AutoMovieEngineFullTurnEpsilon } from "./AutoMovieEngineFullTurnEpsilon";
import { AutoMovieEnginePlanarGeometry } from "./AutoMovieEnginePlanarGeometry";

/*
 * Smallest metre length counted as a real gap or overlap.
 */
const LENGTH_EPSILON: number = 1e-9;

/*
 * Smallest surviving-fraction shortfall counted as a real sliver.
 */
const COVERAGE_EPSILON: number = 1e-12;

/*
 * Greatest relative skew a UV transform is still counted as free of.
 */
const SHEAR_EPSILON: number = 1e-9;

const AXES: readonly IAutoMovieMaterialAssembly["axis"][] = ["x", "y", "z"];

const SENSES: readonly IAutoMovieMaterialAssembly["sense"][] = [
  "positive",
  "negative",
];

const SUBSTANCES: readonly IAutoMovieMaterialLayer["substance"][] = [
  "solid",
  "cavity",
  "membrane",
];

const EXPOSURES: readonly IAutoMovieMaterialAssembly["faces"]["first"][] = [
  "exposed",
  "concealed",
];

/*
 * Largest metre slack a summed build-up may differ from its host by.
 */
const THICKNESS_EPSILON: number = 1e-9;

/*
 * The three ways a powered run may stand: driven either way, or not at all.
 */
const CONNECTOR_DRIVES: readonly IAutoMovieConnectorState["drive"][] = [
  "forward",
  "reverse",
  "still",
];

/*
 * Shortest distance, in metres, two consecutive route stations may sit apart.
 */
const ROUTE_EPSILON: number = 1e-9;

/*
 * Largest disagreement, in metres, between a stated step run and its route.
 */
const STEP_TOLERANCE: number = 1e-3;

/*
 * Largest disagreement, in radians, between a stated slope and its route.
 */
const SLOPE_TOLERANCE: number = 1e-6;

const CONNECTOR_KINDS: readonly IAutoMovieBuiltConnector["kind"][] = [
  "passage",
  "stair",
  "ramp",
  "lift",
  "escalator",
  "moving-walk",
  "ladder",
  "bridge",
  "other",
];

/*
 * Largest deviation from unit norm a stated slot rotation may carry.
 */
const UNIT_QUATERNION_EPSILON: number = 1e-6;

/*
 * The three world axes every vector check walks.
 */
const VALIDATE_BUILT_POPULATION_AXES: readonly ("x" | "y" | "z")[] = [
  "x",
  "y",
  "z",
];

/*
 * A plane normal this short or shorter has no direction.
 */
const PLANE_NORMAL_EPSILON: number = 1e-12;

/*
 * A facet whose doubled area is this small or smaller bounds nothing.
 */
const FACET_AREA_EPSILON: number = 1e-12;

/*
 * Linear-basis round-trip tolerance, scaled by max(1, largest basis entry).
 */
const MATRIX_ROUND_TRIP_EPSILON: number = 1e-8;

const SHEAR_ADVICE: string =
  "which cannot be lowered to the scene's world TRS; keep rotated descendants below uniformly scaled ancestors";

/*
 * A travel axis this short or shorter has no direction.
 */
const AXIS_EPSILON: number = 1e-12;

/*
 * Direction length floor and unit-dot slack from parallel.
 */
const VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON: number = 1e-12;

/** Public operations for Auto Movie Engine Architecture. */
export namespace AutoMovieEngineArchitecture {
  /**
   * Measure every laid piece and every neighbouring pair against the
   * declaration.
   *
   * Per-piece findings come first, in placement order, so a defect that belongs
   * to one piece is never buried under the pair findings its neighbours
   * produced: a `sliver` when its surviving coverage is below `minimumPiece`,
   * and an `unsupported-piece` when an exclusion punched it, because the convex
   * procedural kernel has no boolean difference to build that piece. Pair
   * findings follow for each piece against its later neighbours in placement
   * order: a `module-overlap` when the pieces interpenetrate, otherwise, within
   * the adjacency gap, a `joint-deviation` when the joint is off `joint` by
   * more than `jointTolerance`, and a `grain-break` when the grain turns by
   * more than `grainToleranceDeg`, unless that tolerance is null.
   *
   * Candidate pairs share a centre bucket or one of its eight neighbours. The
   * cell width is the largest module diagonal plus adjacency. With finite,
   * well-scaled generated convex geometry, Euclidean-near pieces fit this broad
   * phase because each lies within half its module diagonal of its centre.
   * Partners are sorted by placement index before measurement.
   *
   * The narrow phase uses the largest edge-normal projection gap, not Euclidean
   * distance. A diagonally distant pair inside neighbouring buckets can
   * therefore still report a small joint; a projection-close pair outside those
   * buckets is not tested. Findings describe this combined bucket/projection
   * policy, not exhaustive Euclidean or projection-gap neighbourhoods.
   * Measurements use clipped outlines rather than uncut module rectangles.
   *
   * @param pattern The validated declaration whose limits are applied.
   * @param placements The run's placements, in run order.
   * @returns Every quality finding, per-piece findings first.
   */
  export function patternFindings(
    pattern: IAutoMovieSurfacePattern,
    placements: readonly IAutoMoviePatternPlacement[],
  ): IAutoMoviePatternFinding[] {
    const findings: IAutoMoviePatternFinding[] = [];
    for (const placement of placements) {
      if (placement.coverage < pattern.minimumPiece - COVERAGE_EPSILON)
        findings.push({
          kind: "sliver",
          occurrences: [placement.id],
          measured: placement.coverage,
          limit: pattern.minimumPiece,
          detail: `occurrence "${placement.id}" survives at ${placement.coverage} of a module, below the ${pattern.minimumPiece} minimum piece`,
        });
      if (placement.punchedArea > 0)
        findings.push({
          kind: "unsupported-piece",
          occurrences: [placement.id],
          measured: placement.punchedArea,
          limit: 0,
          detail: `occurrence "${placement.id}" is cut by an exclusion, so its true piece is the outline minus that area; the convex procedural kernel has no boolean difference and cannot build it`,
        });
    }
    if (placements.length === 0) return findings;

    let largest: number = 0;
    for (const placement of placements)
      largest = Math.max(
        largest,
        Math.sqrt(
          placement.size.u * placement.size.u +
            placement.size.v * placement.size.v,
        ),
      );
    const cellSize: number = largest + pattern.adjacency;
    const buckets: Map<string, number[]> = new Map();
    placements.forEach(
      (placement: IAutoMoviePatternPlacement, index: number): void => {
        const key: string = bucketKey(placement, cellSize, 0, 0);
        const bucket: number[] | undefined = buckets.get(key);
        if (bucket === undefined) buckets.set(key, [index]);
        else bucket.push(index);
      },
    );
    placements.forEach(
      (placement: IAutoMoviePatternPlacement, index: number): void => {
        const partners: Set<number> = new Set();
        for (let du: number = -1; du <= 1; ++du)
          for (let dv: number = -1; dv <= 1; ++dv)
            for (const candidate of buckets.get(
              bucketKey(placement, cellSize, du, dv),
            ) ?? [])
              if (candidate > index) partners.add(candidate);
        for (const partner of [...partners].sort(
          (left: number, right: number): number => left - right,
        ))
          judgePair(pattern, placement, placements[partner]!, findings);
      },
    );
    return findings;
  }

  /**
   * Turn whole occurrences into computed instance slots and name the ones that
   * cannot be.
   *
   * A repeated module is a GPU instance, never duplicated vertex data, so the
   * whole modules leave here as explicit full-TRS slots: the occurrence id
   * becomes the slot id, the in-plane rotation becomes a real unit quaternion
   * rather than a yaw, and the module's two face dimensions plus its thickness
   * become a per-axis scale rather than a uniform one. A prototype table, when
   * given, is indexed by the occurrence's own seeded variant, so the variation
   * the run drew is the variation the instancer draws.
   *
   * A cut piece is not an instance and is not pretended to be one. Scaling a
   * whole module down to a cut piece's bounding box would render a tile that is
   * the wrong shape and the wrong size, so cut occurrences are returned by id
   * for the caller to build as geometry.
   *
   * The prototype's local `+X` maps to the module's U extent, local `+Y` to its
   * V extent, and local `+Z` to the face normal, which is `u × v`.
   *
   * A host that folds at a corner or curves is one developed face standing on
   * several flat panels, so a zone may name its own
   * {@link IAutoMoviePatternFacet} and every zone that does not stays on
   * {@link frame}.
   *
   * Throws when the thickness is not a finite positive number, a frame or facet
   * value is not finite, an axis is not unit length or the two axes are not
   * perpendicular within `1e-6`, a facet names a zone the run did not lay or
   * repeats one, or an occurrence's variant has no entry in `prototypes`.
   */
  export function patternInstanceTransforms(
    props: IAutoMoviePatternInstanceTransforms.IProps,
  ): IAutoMoviePatternInstancing {
    positive(props.thickness, "pattern module thickness");
    const flat: IResolvedPanel = resolvePanel(
      { u: 0, v: 0 },
      props.frame,
      "pattern face frame",
    );
    const panels: Map<string, IResolvedPanel> = resolveFacets(
      props.result,
      props.facets ?? [],
    );
    const transforms: IAutoMovieExplicitInstanceTransform[] = [];
    const cut: string[] = [];
    for (const placement of props.result.placements) {
      if (placement.cut !== "none") {
        cut.push(placement.id);
        continue;
      }
      const panel: IResolvedPanel = panels.get(placement.zone) ?? flat;
      const angle: number =
        placement.rotationDeg * AutoMovieEngineQuaternion.DEG2RAD;
      const axisU: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(panel.u, Math.cos(angle)),
        AutoMovieEngineVector3.scale(panel.v, Math.sin(angle)),
      );
      const slot: IAutoMovieExplicitInstanceTransform = {
        id: placement.id,
        translation: AutoMovieEngineVector3.add(
          panel.origin,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(
              panel.u,
              placement.center.u - panel.anchor.u,
            ),
            AutoMovieEngineVector3.scale(
              panel.v,
              placement.center.v - panel.anchor.v,
            ),
          ),
        ),
        rotation: AutoMovieEngineMath.quaternionFromBasis(
          axisU,
          AutoMovieEngineVector3.cross(panel.normal, axisU),
          panel.normal,
        ),
        scale: {
          x: placement.size.u,
          y: placement.size.v,
          z: props.thickness,
        },
      };
      if (props.prototypes !== undefined) {
        const prototype: string | undefined = props.prototypes[placement.variant];
        if (prototype === undefined)
          throw new Error(
            `pattern occurrence "${placement.id}" draws variant ${placement.variant}, which the ${props.prototypes.length} declared prototypes do not cover`,
          );
        slot.prototype = prototype;
      }
      transforms.push(slot);
    }
    return { transforms, cut };
  }

  /**
   * The unsigned area, in square metres, a face-local outline encloses.
   *
   * The outline closes from its last corner to its first and may wind either
   * way. With suitable finite intermediates, fewer than three corners give
   * zero; an empty ring always gives zero. Non-finite input/products can
   * instead yield `NaN` or infinity.
   *
   * @param polygon Simple outline in face-local metres.
   * @returns The absolute shoelace result; non-finite intermediates can yield
   *   `NaN` or infinity.
   */
  export function patternPolygonArea(
    polygon: readonly IAutoMoviePatternPoint[],
  ): number {
    let twice: number = 0;
    for (let index: number = 0; index < polygon.length; ++index) {
      const from: IAutoMoviePatternPoint = polygon[index]!;
      const to: IAutoMoviePatternPoint = polygon[(index + 1) % polygon.length]!;
      twice += from.u * to.v - to.u * from.v;
    }
    return Math.abs(twice) / 2;
  }

  /**
   * Say how each laid piece samples its material, in the UV transform the PBR
   * record already carries.
   *
   * A pattern is not a texture repeat, but what a laid piece finally shows is
   * still a texture, and the way to show it is the one the material record
   * already has: an `offset`, a `scale`, and a `rotationDeg` on its texture
   * reference. Nothing new is invented here and no second texturing path is
   * opened; what this adds is the arithmetic that turns a piece's own place,
   * size, rotation, grain, and flip into that transform, so a book-matched pair
   * is a real mirrored image rather than two slabs a viewer cannot tell apart.
   *
   * The mesh UV this is applied to is a point's place inside the module
   * rectangle the occurrence was generated at, normalized: the binding this
   * fills in is a `"normalized"` coordinate source and not the
   * `"surface-metres"` one an atlas-bearing procedural surface emits, so a
   * prototype has to be a unit square by construction rather than by luck, and
   * the binding has to say which arithmetic it was written in. A whole piece
   * therefore spans `[0, 1]` on both axes, which is what a unit-square
   * prototype gives, and a cut piece spans the sub-rectangle the cut left it
   * rather than being renormalized over its own outline, because a renormalized
   * cut piece would show the whole image squeezed into the surviving sliver.
   * The sheet is turned by the piece's own
   * {@link IAutoMoviePatternPlacement.grainDeg}, so a board whose grain runs
   * along it samples straight while a slab set across the grain samples across
   * it.
   *
   * One call states one material's sheet. A run whose zones carry different
   * materials calls it once per material and keeps the occurrences belonging to
   * that material's zones, exactly as the prototype table is stated per call.
   *
   * At zero texture centre, the viewer/Three matrix is `diag(scale) ·
   * R(-rotationDeg) · uv + offset`: it rotates the UV column vector first, then
   * applies axis scales. Orthogonal rows admit this ideal factorization; the
   * implementation accepts their relative dot product within `1e-9` and reports
   * larger residual skew by occurrence id.
   *
   * Every placement of the run lands in exactly one of the two lists, in
   * placement order. Throws when a tile length is not above zero.
   */
  export function patternTextureTransforms(
    props: IAutoMoviePatternTextureTransforms.IProps,
  ): IAutoMoviePatternTexturing {
    positive(props.tile.u, "pattern texture tile u");
    positive(props.tile.v, "pattern texture tile v");
    const sheet: IAutoMoviePatternTextureSheet = props.sheet;
    const transforms: IAutoMoviePatternTextureTransform[] = [];
    const sheared: string[] = [];
    for (const placement of props.result.placements) {
      const grain: number =
        placement.grainDeg * AutoMovieEngineQuaternion.DEG2RAD;
      const turn: number =
        placement.rotationDeg * AutoMovieEngineQuaternion.DEG2RAD - grain;
      const cosine: number = Math.cos(turn);
      const sine: number = Math.sin(turn);
      const width: number = placement.mirror
        ? -placement.size.u
        : placement.size.u;
      const height: number = placement.size.v;
      // The two rows of `diag(1/tile) · R(turn) · diag(width, height)`: the map
      // from the piece's own unit UV onto the sheet's.
      const first: IUvRow = {
        x: (cosine * width) / props.tile.u,
        y: (-sine * height) / props.tile.u,
      };
      const second: IUvRow = {
        x: (sine * width) / props.tile.v,
        y: (cosine * height) / props.tile.v,
      };
      const across: number = Math.hypot(first.x, first.y);
      const down: number = Math.hypot(second.x, second.y);
      if (
        Math.abs(first.x * second.x + first.y * second.y) >
        SHEAR_EPSILON * across * down
      ) {
        sheared.push(placement.id);
        continue;
      }
      // `diag(scale) · R(angle)` has second row `ry · (sin, cos)`, so
      // the angle is read off that row and `ry` is its length. That leaves the
      // first row as `rx · (cos, -sin)`, whose signed length along the same
      // direction is the pair's determinant over `ry`, which is where a flipped
      // piece shows up as a negative scale.
      const angle: number = Math.atan2(second.x, second.y);
      const base: IUvRow =
        sheet.kind === "module"
          ? { x: 0.5, y: 0.5 }
          : sheetPoint(placement.center, sheet.origin, grain, props.tile);
      transforms.push({
        id: placement.id,
        offset: {
          x: base.x - (first.x + first.y) / 2,
          y: base.y - (second.x + second.y) / 2,
        },
        scale: {
          x: (first.x * second.y - first.y * second.x) / down,
          y: down,
        },
        rotationDeg: -angle / AutoMovieEngineQuaternion.DEG2RAD,
      });
    }
    return { transforms, sheared };
  }

  /**
   * Canonicalize an authored face-local polygon to a counter-clockwise convex
   * outline, or throw.
   *
   * Treats the input as an unordered point set and compares hull/input counts.
   * Interior, duplicate and collinear points dropped by the hull cause refusal.
   * Authored boundary order is discarded: even a self-crossing ordering of
   * convex-position points can be accepted and reordered.
   *
   * Throws an `Error` prefixed with `label` for fewer than three non-collinear
   * corners, and for any corner the hull drops.
   *
   * @param polygon Authored corners, in face-local metres and any winding.
   * @param label Field name the refusals start with.
   * @returns The same corners as a counter-clockwise convex outline.
   */
  export function canonicalPatternPolygon(
    polygon: readonly IAutoMoviePatternPoint[],
    label: string,
  ): IAutoMoviePatternPoint[] {
    const hull: IAutoMoviePatternPoint[] = AutoMovieEngineMath.prepareConvexHull2D()(
      polygon.map(
        (point: IAutoMoviePatternPoint): IAutoMovieVector3 => ({
          x: point.u,
          y: 0,
          z: point.v,
        }),
      ),
    ).map(
      (point: IAutoMovieVector3): IAutoMoviePatternPoint => ({
        u: point.x,
        v: point.z,
      }),
    );
    if (hull.length < 3)
      throw new Error(`${label} needs at least three non-collinear points`);
    if (hull.length !== polygon.length)
      throw new Error(`${label} must be convex and contain no interior points`);
    return hull;
  }

  /**
   * Clip a convex face-local pattern outline by its canonical counter-clockwise
   * boundary.
   *
   * Pattern coordinates remain face-local metres; this adapter changes their
   * record shape only. The shared Sutherland-Hodgman operation retains subject
   * winding and previous/current traversal order. Strict crossings avoid
   * duplicate corners on an edge. Disjoint inputs yield an empty list; point or
   * line contact can yield a zero-area outline. Convex well-scaled coordinates
   * remain caller premises without directed rounding or independent convexity
   * validation here.
   *
   * @param subject Convex outline to clip, in face-local metres.
   * @param clipper Counter-clockwise convex outline in the same frame and unit.
   * @returns Newly allocated intersection records, possibly empty or zero-area.
   */
  export function clipPatternPolygon(
    subject: readonly IAutoMoviePatternPoint[],
    clipper: readonly IAutoMoviePatternPoint[],
  ): IAutoMoviePatternPoint[] {
    return AutoMovieEngineGeometry.intersectConvexPolygons(
      subject.map((point: IAutoMoviePatternPoint): [number, number] => [
        point.u,
        point.v,
      ]),
      clipper.map((point: IAutoMoviePatternPoint): [number, number] => [
        point.u,
        point.v,
      ]),
    ).map(
      (point: [number, number]): IAutoMoviePatternPoint => ({
        u: point[0],
        v: point[1],
      }),
    );
  }

  /**
   * Judge one layered build-up: its layers, its finishes, and its total.
   *
   * The checks fall into three groups the requirement names separately. Layer
   * conflicts are contradictions inside a layer: a cavity that carries a
   * substance, a solid with no thickness, a substance id that resolves to
   * nothing. Finish defects are contradictions between the stack and the faces
   * it presents: an exposed face with nothing finishing it, a finish laid over
   * another finish, a finish buried where it will never be seen, a finish spent
   * on a concealed face. Dimension conflicts are contradictions with the host:
   * a build-up whose layers do not sum to the thickness the host was drawn at.
   *
   * A single-layer stack presents both faces with the same layer, so its finish
   * answers for whichever of them is exposed rather than being demanded twice.
   *
   * A wrapping layer must belong to the run of wrapping layers starting at one
   * face; one behind a non-wrapping layer is refused. Ids must be unique within
   * the assembly, the axis, sense, exposures and substances must be known
   * words, the offset finite, and at least one layer present. Every finding is
   * reported at once with a `$input` path, and none throws. With `host`, the
   * summed thickness must equal the host's within 1e-9 m; with `substances`,
   * every non-cavity layer's material must name one of them by id.
   *
   * @param props.assembly Layered build-up to judge.
   * @param props.substances Substances the layers may cite, or omitted.
   * @param props.host Host dimension the layers must sum to, or omitted.
   * @returns Success, or every violation found.
   */
  export function validateMaterialAssembly(
    props: IAutoMovieValidateMaterialAssembly.IProps,
  ): IAutoMovieValidation {
    const assembly: IAutoMovieMaterialAssembly = props.assembly;
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";
    const layers: readonly IAutoMovieMaterialLayer[] = assembly.layers;

    if (!AXES.includes(assembly.axis))
      collector.push(
        "type",
        `${root}.axis`,
        `material assembly axis must be one of ${AXES.join(", ")}, but was "${String(assembly.axis)}"`,
        assembly.axis,
      );
    if (!SENSES.includes(assembly.sense))
      collector.push(
        "type",
        `${root}.sense`,
        `material assembly sense must be one of ${SENSES.join(", ")}, but was "${String(assembly.sense)}"`,
        assembly.sense,
      );
    for (const face of ["first", "last"] as const)
      if (!EXPOSURES.includes(assembly.faces[face]))
        collector.push(
          "type",
          `${root}.faces.${face}`,
          `material assembly face exposure must be one of ${EXPOSURES.join(", ")}, but was "${String(assembly.faces[face])}"`,
          assembly.faces[face],
        );
    if (layers.length === 0)
      collector.push(
        "range",
        `${root}.layers`,
        "a material assembly needs at least one layer",
        layers.length,
      );

    const substanceIds: Set<string> | null =
      props.substances === undefined
        ? null
        : new Set(
            props.substances.map(
              (substance: IAutoMovieMaterialSubstance): string => substance.id,
            ),
          );
    const ids: Set<string> = new Set();
    layers.forEach((layer: IAutoMovieMaterialLayer, index: number): void => {
      const path: string = `${root}.layers[${index}]`;
      if (ids.has(layer.id))
        collector.push(
          "type",
          `${path}.id`,
          `material layer id "${layer.id}" must be unique within assembly "${assembly.id}"`,
          layer.id,
        );
      ids.add(layer.id);
      collector.nonEmpty(`${path}.role`, layer.role, "material layer role");
      if (!SUBSTANCES.includes(layer.substance))
        collector.push(
          "type",
          `${path}.substance`,
          `material layer substance must be one of ${SUBSTANCES.join(", ")}, but was "${String(layer.substance)}"`,
          layer.substance,
        );
      if (layer.thickness < 0)
        collector.push(
          "range",
          `${path}.thickness`,
          `material layer thickness must be >= 0, but was ${layer.thickness}`,
          layer.thickness,
        );
      else if (layer.substance !== "membrane" && layer.thickness === 0)
        collector.push(
          "range",
          `${path}.thickness`,
          `a ${layer.substance} layer must be thicker than zero; only a membrane may measure nothing`,
          layer.thickness,
        );
      if (layer.substance === "cavity") {
        if (layer.material !== null)
          collector.push(
            "type",
            `${path}.material`,
            "a cavity layer is an air gap and carries no substance",
            layer.material,
          );
        if (layer.finish)
          collector.push(
            "type",
            `${path}.finish`,
            "a cavity layer has no surface and cannot be a finish",
            layer.finish,
          );
      } else if (layer.material === null)
        collector.push(
          "type",
          `${path}.material`,
          `a ${layer.substance} layer must cite a substance`,
          layer.material,
        );
      else if (substanceIds !== null && !substanceIds.has(layer.material))
        collector.push(
          "type",
          `${path}.material`,
          `material layer substance "${layer.material}" does not resolve`,
          layer.material,
        );
    });

    appendFinishDefects(assembly, collector, root);
    appendWrapDefects(layers, collector, root);

    const total: number = layers.reduce(
      (sum: number, layer: IAutoMovieMaterialLayer): number =>
        sum + layer.thickness,
      0,
    );
    if (
      layers.every(
        (layer: IAutoMovieMaterialLayer): boolean => layer.thickness >= 0,
      )
    ) {
      const direction: number = assembly.sense === "positive" ? 1 : -1;
      let cursor: number = assembly.offset;
      for (const layer of layers) cursor += direction * layer.thickness;
    }

    if (props.host !== undefined) {
      if (props.host.thickness <= 0)
        collector.push(
          "range",
          `${root}.layers`,
          `host thickness must be > 0, but was ${props.host.thickness}`,
          props.host.thickness,
        );
      else if (Math.abs(total - props.host.thickness) > THICKNESS_EPSILON)
        collector.push(
          "range",
          `${root}.layers`,
          `layer thicknesses must sum to the host thickness ${props.host.thickness} m, but summed to ${total} m`,
          total,
          total - props.host.thickness,
        );
    }

    return collector.toValidation();
  }

  /**
   * Range-check one substance record.
   *
   * The engine ships no substances, so every value here is the production's own
   * and every measured property is optional. What the engine owns is the
   * refusal: a negative density, an absorption above one, or a vapour
   * resistance below still air are not measurements a later study can use, and
   * a study that silently consumes them reports a number nobody can trace back
   * to a defect.
   *
   * A null property is unmeasured and passes. A present one must be in range:
   * density, specific heat and service life above 0, thermal conductivity at
   * least 0, sound absorption within [0, 1], and vapour resistance at least 1,
   * the factor of still air. The classification must be non-blank, and a
   * present name too. Every finding is returned with a `$input` path; nothing
   * throws, and the surface id is not resolved against any material.
   *
   * @param props.substance Substance record to range-check.
   * @returns Success, or every violation found.
   */
  export function validateMaterialSubstance(
    props: IAutoMovieValidateMaterialSubstance.IProps,
  ): IAutoMovieValidation {
    const substance: IAutoMovieMaterialSubstance = props.substance;
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";
    collector.nonEmpty(
      `${root}.classification`,
      substance.classification,
      "substance classification",
    );
    if (substance.name !== null)
      collector.nonEmpty(`${root}.name`, substance.name, "substance name");
    above(
      substance.density,
      0,
      `${root}.density`,
      "substance density",
      collector,
    );
    atLeast(
      substance.thermalConductivity,
      0,
      `${root}.thermalConductivity`,
      "substance thermal conductivity",
      collector,
    );
    above(
      substance.specificHeat,
      0,
      `${root}.specificHeat`,
      "substance specific heat",
      collector,
    );
    if (substance.soundAbsorption !== null)
      collector.range(
        `${root}.soundAbsorption`,
        substance.soundAbsorption,
        0,
        1,
        "substance sound absorption",
      );
    atLeast(
      substance.vapourResistance,
      1,
      `${root}.vapourResistance`,
      "substance vapour resistance",
      collector,
    );
    above(
      substance.serviceLife,
      0,
      `${root}.serviceLife`,
      "substance service life",
      collector,
    );
    return collector.toValidation();
  }

  /**
   * Validate a building's boundaries and the faces openings are cut in.
   *
   * Each boundary needs a unique id, a non-blank kind, one or two spaces it
   * encloses or separates, and space and element references that resolve once
   * each. A stated face needs a finite origin, a unit rotation, a positive
   * thickness, and an outline of at least 3 distinct finite corners that
   * encloses area without crossing itself. Findings are pushed under
   * `<root>.boundaries`.
   *
   * @param environment Building whose boundaries are checked.
   * @param root Violation path of the building record, `$input`.
   * @param spaceIds Declared space ids.
   * @param elementIds Declared element ids.
   * @param collector Sink that receives the violations.
   * @returns The declared boundary ids, and every face that passed its checks
   *   by boundary id, so openings are only placed on a usable face.
   */
  export function validateBuiltBoundaries(
    environment: IAutoMovieBuiltEnvironment,
    root: string,
    spaceIds: ReadonlySet<string>,
    elementIds: ReadonlySet<string>,
    collector: IAutoMovieViolationAppendSink.IPlacementTextItems,
  ): IAutoMovieBuiltBoundaryIndex.IMutable {
    const ids: Set<string> = collectDeclaredIds(
      environment.boundaries,
      `${root}.boundaries`,
      "boundary",
      collector,
    );
    const faces: Map<string, IAutoMovieBoundaryFace> = new Map();
    environment.boundaries.forEach(
      (boundary: IAutoMovieBuiltBoundary, index: number): void => {
        const path: string = `${root}.boundaries[${index}]`;
        collector.nonEmpty(`${path}.kind`, boundary.kind, "boundary kind");
        if (boundary.spaces.length < 1 || boundary.spaces.length > 2)
          collector.push(
            "range",
            `${path}.spaces`,
            `a boundary must enclose one space or separate two, but cited ${boundary.spaces.length}`,
            boundary.spaces,
          );
        AutoMovieEngineValidation.validateDeclaredReferences(
          boundary.spaces,
          spaceIds,
          `${path}.spaces`,
          "logical space",
          collector,
        );
        AutoMovieEngineValidation.validateDeclaredReferences(
          boundary.elements,
          elementIds,
          `${path}.elements`,
          "building element",
          collector,
        );
        if (boundary.face === undefined) return;
        const face: IAutoMovieBoundaryFace = boundary.face;
        const before: number = collector.items.length;
        collector.unitQuaternion(
          `${path}.face.rotation`,
          face.rotation,
          "boundary face rotation",
        );
        collector.positive(
          `${path}.face.thickness`,
          face.thickness,
          "boundary thickness",
        );
        if (
          AutoMovieEngineBuiltEnvironment.outlineIsClosed(
            face.outline,
            3,
            `${path}.face.outline`,
            "boundary face outline",
            collector,
          )
        )
          AutoMovieEngineBuiltEnvironmentWorkflow.appendRegionDefects(
            face.outline,
            `${path}.face.outline`,
            "boundary face outline",
            collector,
          );
        if (collector.items.length === before) faces.set(boundary.id, face);
      },
    );
    return { ids, faces };
  }

  /**
   * Validate a work's building units and that they own every element and space
   * exactly once.
   *
   * A work needs at least one unit, each with a unique id. A unit's root
   * element and root space must resolve and have no parent, and no two units
   * may share a root. Then every element and every space must reach, through
   * its parents, a topmost record that is some unit's root; one that does not
   * is reported on its own `parent` path, naming its topmost record. A walk
   * that hits a dangling or cyclic parent stops silently, because that defect
   * is reported on its own path. Findings are pushed under `<root>.buildings`,
   * `<root>.elements` and `<root>.spaces`.
   *
   * @param environment Building record whose units are checked.
   * @param root Violation path of the building record, `$input`.
   * @param collector Sink that receives the violations.
   */
  export function validateBuiltBuildings(
    environment: IAutoMovieBuiltEnvironment,
    root: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const buildingIds: Set<string> = collectDeclaredIds(
      environment.buildings,
      `${root}.buildings`,
      "building unit",
      collector,
    );
    if (environment.buildings.length === 0)
      collector.push(
        "range",
        `${root}.buildings`,
        "a built-environment work needs at least one building unit",
        environment.buildings,
      );
    const elementParents: Map<string, string | null> = parentsOf(
      environment.elements,
    );
    const spaceParents: Map<string, string | null> = parentsOf(
      environment.spaces,
    );
    const elementRoots: Set<string> = new Set();
    const spaceRoots: Set<string> = new Set();
    environment.buildings.forEach(
      (building: IAutoMovieBuildingUnit, index: number): void => {
        const path: string = `${root}.buildings[${index}]`;
        if (buildingIds.has(building.id)) {
          checkRoot(
            elementParents,
            building.element,
            `${path}.element`,
            "building root element",
            collector,
          );
          checkRoot(
            spaceParents,
            building.space,
            `${path}.space`,
            "building root space",
            collector,
          );
        }
        if (elementRoots.has(building.element))
          collector.push(
            "type",
            `${path}.element`,
            `building root element "${building.element}" is already owned by another building unit`,
            building.element,
          );
        if (spaceRoots.has(building.space))
          collector.push(
            "type",
            `${path}.space`,
            `building root space "${building.space}" is already owned by another building unit`,
            building.space,
          );
        elementRoots.add(building.element);
        spaceRoots.add(building.space);
      },
    );
    appendOwnership(
      environment.elements,
      elementParents,
      elementRoots,
      `${root}.elements`,
      "building element",
      "root element",
      collector,
    );
    appendOwnership(
      environment.spaces,
      spaceParents,
      spaceRoots,
      `${root}.spaces`,
      "logical space",
      "root space",
      collector,
    );
  }

  /**
   * Refuse a carriage that does not stand in the space its state says it
   * serves.
   *
   * A named stop is a claim about geometry, so it is settled against geometry:
   * the state is applied, the element the carriage drives is placed, and its
   * own origin has to land inside the space or a space below it, by
   * `builtEnvironmentContainsPoint`. A space whose subtree states no volume is
   * skipped rather than failed, because a purely semantic container has no
   * stated interior for the car to be in. A stated but unbounded cell is not
   * skipped merely because it has no finite bounds.
   *
   * Every other member stands where its own current state puts it, the same
   * rule the swept envelope follows, so a state is measured as the one change
   * it makes rather than against a configuration nothing declared. Findings are
   * pushed at the claiming value's `serves` path.
   *
   * @param environment Building already free of validation errors.
   * @param root Violation path of the building record, `$input`.
   * @param collector Sink that receives the violations.
   */
  export function validateBuiltCarriageService(
    environment: IAutoMovieBuiltEnvironment,
    root: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    function bounded(spaceId: string): boolean {
      const included: string[] = AutoMovieEngineBuiltEnvironment.spaceSubtree(
        environment.spaces,
        spaceId,
      );
      return environment.spaces.some(
        (space: IAutoMovieBuiltSpace): boolean =>
          included.includes(space.id) && AutoMovieEngineBuiltEnvironment.spaceStatesVolume(space),
      );
    }
    environment.connectors.forEach(
      (connector: IAutoMovieBuiltConnector, index: number): void => {
        const operation: IAutoMovieBuiltConnector["operation"] =
          connector.operation;
        if (operation === undefined) return;
        const carriages: Map<string, IAutoMovieConnectorCarriage> = new Map(
          operation.carriages.map(
            (
              carriage: IAutoMovieConnectorCarriage,
            ): [string, IAutoMovieConnectorCarriage] => [carriage.id, carriage],
          ),
        );
        operation.states.forEach(
          (state: IAutoMovieConnectorState, stateIndex: number): void => {
            const claims: IValidateBuiltCarriageServiceClaim[] = [];
            state.carriages.forEach(
              (entry: IAutoMovieCarriageValue, valueIndex: number): void => {
                if (entry.serves !== null && bounded(entry.serves))
                  claims.push({
                    space: entry.serves,
                    carriage: entry.carriage,
                    at: valueIndex,
                  });
              },
            );
            if (claims.length === 0) return;
            const matrices: number[][] = AutoMovieEngineBuiltEnvironment.environmentWorldMatrices(
              environment,
              (
                member: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector,
              ): string =>
                member === connector ? state.id : member.operation!.state,
            );
            for (const claim of claims) {
              const carriage: IAutoMovieConnectorCarriage = carriages.get(
                claim.carriage,
              )!;
              const point: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(
                matrices[
                  environment.elements.findIndex(
                    (element: IAutoMovieBuiltElement): boolean =>
                      element.id === carriage.element,
                  )
                ]!,
              );
              if (
                AutoMovieEngineBuiltEnvironment.environmentContainsPoint(environment, claim.space, point) ===
                false
              )
                collector.push(
                  "range",
                  `${root}.connectors[${index}].operation.states[${stateIndex}].carriages[${claim.at}].serves`,
                  `operating state "${state.id}" stands carriage "${carriage.id}" at (${point.x}, ${point.y}, ${point.z}), which is outside the space "${claim.space}" it serves`,
                  claim.space,
                );
            }
          },
        );
      },
    );
  }

  /**
   * Validate the further spaces a run serves along its own route.
   *
   * A landing is a stop, and a stop stated twice, stated at an end the run
   * already names, or stated out of order is a stop later work cannot place.
   * Each landing's space must resolve, differ from the run's `from` and `to`,
   * and appear once; its arc-length fraction `at` must lie strictly inside `(0,
   * 1)`, because both ends are already served by the run's own endpoints, and
   * strictly increase from the landing before it. Findings are pushed under
   * `<path>.landings`; a run with no landings is skipped.
   *
   * @param connector Run whose landings are checked.
   * @param path Violation path of the connector.
   * @param spaces Declared space ids.
   * @param collector Sink that receives the violations.
   */
  export function validateBuiltConnectorLandings(
    connector: IAutoMovieBuiltConnector,
    path: string,
    spaces: ReadonlySet<string>,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const landings: IAutoMovieConnectorLanding[] | undefined = connector.landings;
    if (landings === undefined) return;
    const seen: Set<string> = new Set();
    landings.forEach(
      (landing: IAutoMovieConnectorLanding, index: number): void => {
        const landingPath: string = `${path}.landings[${index}]`;
        if (!spaces.has(landing.space))
          collector.push(
            "type",
            `${landingPath}.space`,
            `connector landing space "${landing.space}" does not resolve`,
            landing.space,
          );
        if (landing.space === connector.from || landing.space === connector.to)
          collector.push(
            "type",
            `${landingPath}.space`,
            `connector landing "${landing.space}" restates an endpoint of connector "${connector.id}"`,
            landing.space,
          );
        if (seen.has(landing.space))
          collector.push(
            "type",
            `${landingPath}.space`,
            `connector landing "${landing.space}" is stated twice`,
            landing.space,
          );
        seen.add(landing.space);
        if (landing.at <= 0 || landing.at >= 1)
          collector.push(
            "range",
            `${landingPath}.at`,
            `a connector landing stops between the run's own ends, so its arc-length fraction must be within (0, 1), but was ${landing.at}`,
            landing.at,
          );
        else if (index > 0 && landing.at <= landings[index - 1]!.at)
          collector.push(
            "range",
            `${landingPath}.at`,
            `connector landings must strictly increase along the route, but ${landing.at} followed ${landings[index - 1]!.at}`,
            landing.at,
          );
      },
    );
  }

  /**
   * Validate the travelling carriages, named states, and stops of one run.
   *
   * An operated connector must name the elements it is built from, and declare
   * at least one carriage and one state. Each carriage needs a unique id, an
   * element that resolves and is one of the run's elements or below one, and a
   * valid travel by {@link validateBuiltTravelMotion}; no element may be driven
   * by two members of the whole work, which `driven` records across every
   * opening and connector and is updated here. Each state needs a unique id and
   * a known drive, may drive in `reverse` only on a bidirectional run, and
   * gives every carriage exactly one value inside its travel; a carriage's
   * `serves` must be one of the run's stops, its endpoints or landings. The
   * current state must resolve. Findings are pushed under `path`; a run with no
   * operation is skipped.
   *
   * @param props.connector Run whose operation is checked.
   * @param props.path Violation path of the connector.
   * @param props.elements Every element of the work.
   * @param props.elementIds Declared element ids.
   * @param props.driven Which member already drives each element, updated.
   * @param props.collector Sink that receives the violations.
   */
  export function validateBuiltConnectorOperation(
    props: IAutoMovieValidateBuiltConnectorOperation.IProps,
  ): void {
    const {
      connector,
      path,
      collector,
    }: [
      {
        connector: IAutoMovieBuiltConnector;
        path: string;
        elements: readonly IAutoMovieBuiltElement[];
        elementIds: ReadonlySet<string>;
        driven: Map<string, string>;
      collector: IAutoMovieViolationAppendSink;
      },
    ][0] = props;
    const operation: IAutoMovieBuiltConnector["operation"] = connector.operation;
    if (operation === undefined) return;
    const base: string = `${path}.operation`;
    if (connector.elements.length === 0)
      collector.push(
        "type",
        `${path}.elements`,
        `connector "${connector.id}" drives a carriage, so it must name the elements it is built from`,
        connector.elements,
      );
    if (operation.carriages.length === 0)
      collector.push(
        "range",
        `${base}.carriages`,
        `connector "${connector.id}" declares an operation with no carriage`,
        operation.carriages.length,
      );
    collectDeclaredIds(
      operation.carriages,
      `${base}.carriages`,
      "carriage",
      collector,
    );
    const carriages: Map<string, IAutoMovieConnectorCarriage> = new Map();
    for (const carriage of operation.carriages)
      if (!carriages.has(carriage.id)) carriages.set(carriage.id, carriage);
    const owned: string[] = AutoMovieEngineBuiltEnvironment.elementSubtree(
      props.elements,
      connector.elements,
    );
    operation.carriages.forEach(
      (carriage: IAutoMovieConnectorCarriage, index: number): void => {
        const carriagePath: string = `${base}.carriages[${index}]`;
        if (!props.elementIds.has(carriage.element))
          collector.push(
            "type",
            `${carriagePath}.element`,
            `carriage element "${carriage.element}" does not resolve`,
            carriage.element,
          );
        else if (connector.elements.length !== 0 && !owned.includes(carriage.element))
          collector.push(
            "type",
            `${carriagePath}.element`,
            `carriage element "${carriage.element}" must be one of the elements connector "${connector.id}" is built from, or descend from one`,
            carriage.element,
          );
        // Doors and runs draw from one displacement table, so a leaf that is
        // also a lift car would lose whichever travel was written first.
        const already: string | undefined = props.driven.get(carriage.element);
        if (already !== undefined)
          collector.push(
            "type",
            `${carriagePath}.element`,
            `carriage element "${carriage.element}" is already driven by ${already}`,
            carriage.element,
          );
        else
          props.driven.set(
            carriage.element,
            `carriage "${carriage.id}" of connector "${connector.id}"`,
          );
        validateBuiltTravelMotion(
          carriage.motion,
          `${carriagePath}.motion`,
          "carriage",
          collector,
        );
      },
    );
    const stops: Set<string> = new Set(
      AutoMovieEngineBuiltEnvironment.connectorStops(connector),
    );
    if (operation.states.length === 0)
      collector.push(
        "range",
        `${base}.states`,
        `connector "${connector.id}" declares an operation with no named state`,
        operation.states.length,
      );
    collectDeclaredIds(
      operation.states,
      `${base}.states`,
      "operating state",
      collector,
    );
    operation.states.forEach(
      (state: IAutoMovieConnectorState, index: number): void => {
        const statePath: string = `${base}.states[${index}]`;
        if (!CONNECTOR_DRIVES.includes(state.drive))
          collector.push(
            "type",
            `${statePath}.drive`,
            `unknown connector drive "${String(state.drive)}"`,
            state.drive,
          );
        else if (state.drive === "reverse" && connector.bidirectional === false)
          collector.push(
            "type",
            `${statePath}.drive`,
            `operating state "${state.id}" drives connector "${connector.id}" in reverse, but the run is one-way`,
            state.drive,
          );
        const seen: Set<string> = new Set();
        state.carriages.forEach(
          (entry: IAutoMovieCarriageValue, valueIndex: number): void => {
            const valuePath: string = `${statePath}.carriages[${valueIndex}]`;
            const carriage: IAutoMovieConnectorCarriage | undefined =
              carriages.get(entry.carriage);
            if (carriage === undefined)
              collector.push(
                "type",
                `${valuePath}.carriage`,
                `operating state "${state.id}" drives unknown carriage "${entry.carriage}"`,
                entry.carriage,
              );
            if (seen.has(entry.carriage))
              collector.push(
                "type",
                `${valuePath}.carriage`,
                `operating state "${state.id}" drives carriage "${entry.carriage}" twice`,
                entry.carriage,
              );
            seen.add(entry.carriage);
            if (entry.serves !== null && !stops.has(entry.serves))
              collector.push(
                "type",
                `${valuePath}.serves`,
                `operating state "${state.id}" has carriage "${entry.carriage}" serve "${entry.serves}", which is neither an endpoint nor a landing of connector "${connector.id}"`,
                entry.serves,
              );
            if (carriage === undefined) return;
            if (
              entry.value < carriage.motion.min ||
              entry.value > carriage.motion.max
            )
              collector.push(
                "range",
                `${valuePath}.value`,
                `operating state "${state.id}" drives carriage "${carriage.id}" to ${entry.value}, outside its travel [${carriage.motion.min}, ${carriage.motion.max}]`,
                entry.value,
              );
          },
        );
        for (const carriage of operation.carriages)
          if (!seen.has(carriage.id))
            collector.push(
              "type",
              `${statePath}.carriages`,
              `operating state "${state.id}" gives carriage "${carriage.id}" no value`,
              carriage.id,
            );
      },
    );
    if (
      !operation.states.some(
        (state: IAutoMovieConnectorState): boolean =>
          state.id === operation.state,
      )
    )
      collector.push(
        "type",
        `${base}.state`,
        `current operating state "${operation.state}" does not resolve`,
        operation.state,
      );
  }

  /**
   * Validate a connector's stations, section spelling, slope, and steps.
   *
   * Consecutive route stations must be more than 1e-9 m apart, and stated
   * station facings must match the route one for one as unit quaternions. A
   * connector states either a constant positive width and clear height or a
   * varying section, never both and never neither; a varying section needs at
   * least 2 stations from `at` 0 to 1, strictly increasing, each with a
   * positive width and clear height. A stated slope must be within [0, PI / 2]
   * radians, and stated steps need a whole count of at least 1 with positive
   * rise and run in metres. When the route is measurable, the slope must agree
   * with the route's `atan2(|rise|, run)` within 1e-6 rad and the steps must
   * climb and run what the route does within 1e-3 m, both measured by
   * {@link builtConnectorGeometry}. The route is measurable when it has at least
   * two finite stations, at least one pair of them distinct, and `measured` is
   * true, which the caller sets only for the first connector bearing an id, the
   * one `builtConnectorGeometry` resolves. Findings are pushed under `path`.
   *
   * @param environment Building the connector belongs to.
   * @param connector Run whose shape is checked.
   * @param path Violation path of the connector.
   * @param measured Whether `builtConnectorGeometry` resolves this record by
   *   id.
   * @param collector Sink that receives the violations.
   */
  export function validateBuiltConnectorShape(
    environment: IAutoMovieBuiltEnvironment,
    connector: IAutoMovieBuiltConnector,
    path: string,
    measured: boolean,
    collector: IAutoMovieViolationAppendSink.IPlacementItems,
  ): void {
    // A route with any length can be measured even with a repeated station,
    // which is reported here; only a route of one repeated point has none.
    let measurable: boolean = false;
    if (connector.route.length >= 2)
      for (let index: number = 0; index + 1 < connector.route.length; ++index)
        if (
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              connector.route[index + 1]!,
              connector.route[index]!,
            ),
          ) <= ROUTE_EPSILON
        )
          collector.push(
            "range",
            `${path}.route[${index + 1}]`,
            "consecutive connector route stations must be distinct",
            connector.route[index + 1],
          );
        else measurable = measured;
    if (connector.orientations !== undefined) {
      if (connector.orientations.length !== connector.route.length)
        collector.push(
          "type",
          `${path}.orientations`,
          `a connector states ${connector.orientations.length} station facings for ${connector.route.length} route points`,
          connector.orientations.length,
        );
      connector.orientations.forEach(
        (rotation: IAutoMovieQuaternion, index: number): void =>
          collector.unitQuaternion(
            `${path}.orientations[${index}]`,
            rotation,
            "connector station facing",
          ),
      );
    }

    const scalar: boolean =
      connector.width !== undefined || connector.clearHeight !== undefined;
    if (connector.sections !== undefined && scalar)
      collector.push(
        "type",
        `${path}.sections`,
        "a connector states a constant width and clear height or a varying section, never both",
        connector.sections.length,
      );
    else if (connector.sections === undefined && !scalar)
      collector.push(
        "range",
        `${path}.width`,
        "a connector must state a constant width and clear height, or a varying section",
        null,
      );
    else if (scalar) {
      collector.positive(`${path}.width`, connector.width, "connector width");
      collector.positive(
        `${path}.clearHeight`,
        connector.clearHeight,
        "connector clear height",
      );
    } else validateSections(connector.sections!, `${path}.sections`, collector);

    const metrics: IAutoMovieConnectorGeometry | null = measurable
      ? AutoMovieEngineBuiltEnvironment.connectorGeometry(
          environment,
          connector.id,
        )
      : null;
    if (connector.slope !== undefined) {
      if (connector.slope < 0 || connector.slope > Math.PI / 2)
        collector.push(
          "range",
          `${path}.slope`,
          `connector slope must be within [0, PI / 2], but was ${connector.slope}`,
          connector.slope,
        );
      else if (
        metrics !== null &&
        Math.abs(connector.slope - metrics.slope) > SLOPE_TOLERANCE
      )
        collector.push(
          "range",
          `${path}.slope`,
          `connector states a slope of ${connector.slope} radians, but its own route rises at ${metrics.slope}`,
          connector.slope,
        );
    }
    if (connector.steps === undefined) return;
    const steps: NonNullable<IAutoMovieBuiltConnector["steps"]> = connector.steps;
    const before: number = collector.items.length;
    if (steps.count < 1)
      collector.push(
        "range",
        `${path}.steps.count`,
        `a stepped connector needs a safe integer step count >= 1, but had ${steps.count}`,
        steps.count,
      );
    collector.positive(`${path}.steps.rise`, steps.rise, "step rise");
    collector.positive(`${path}.steps.run`, steps.run, "step run");
    if (collector.items.length !== before || metrics === null) return;
    if (
      Math.abs(steps.count * steps.rise - Math.abs(metrics.rise)) > STEP_TOLERANCE
    )
      collector.push(
        "range",
        `${path}.steps.rise`,
        `${steps.count} steps of ${steps.rise} m climb ${steps.count * steps.rise} m, but the route climbs ${Math.abs(metrics.rise)} m`,
        steps.rise,
      );
    if (Math.abs(steps.count * steps.run - metrics.run) > STEP_TOLERANCE)
      collector.push(
        "range",
        `${path}.steps.run`,
        `${steps.count} steps of ${steps.run} m run ${steps.count * steps.run} m, but the route runs ${metrics.run} m`,
        steps.run,
      );
  }

  /**
   * Validate the graph, geometry references, and spatial topology of a
   * building.
   *
   * Checks, in order: schema version 1 and metre units; owned models through
   * `validateModel` and runtime model references; logical spaces with their
   * cells or closed shells; the element and space hierarchies for dangling
   * parents and cycles; populations; ownership by exactly one building unit;
   * boundaries and their faces; openings, their voids inside the host face,
   * their operations, and void overlap on one boundary; connectors, their route
   * shape, landings and operations; and the support surfaces through
   * `validateSpace`. Only when none of that produced an error does it run the
   * staged checks: every closed panel fits its void, every carriage stands
   * inside the stated-volume space its state serves, and no operating state
   * composes shear into the element hierarchy.
   *
   * Record defects are collected with `$input` paths, warnings included. Typed
   * containers and executable traversal depth remain premises; this is not a
   * universal non-throw guarantee for arbitrary runtime values or resource
   * exhaustion. Guarded lowering and downstream consumers refuse a rejected
   * record.
   *
   * @param props.environment Building record to validate.
   * @returns Success with any warnings, or every violation found.
   */
  export function validateBuiltEnvironment(
    props: IAutoMovieValidateBuiltEnvironment.IProps,
  ): IAutoMovieValidation {
    const environment: IAutoMovieBuiltEnvironment = props.environment;
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    if (environment.version !== 1)
      collector.push(
        "type",
        `${root}.version`,
        `building schema version must be 1, but was ${environment.version}`,
        environment.version,
      );
    if (environment.units !== "meter")
      collector.push(
        "type",
        `${root}.units`,
        `building units must be "meter", but was ${String(environment.units)}`,
        environment.units,
      );

    const modelIds: Set<string> = collectDeclaredIds(
      environment.models,
      `${root}.models`,
      "model",
      collector,
    );
    environment.models.forEach((model: IAutoMovieModel, index: number): void =>
      appendNested(
        collector,
        AutoMovieEngineModelValidation.validateModel({ model }),
        (path: string): string =>
          path.replace("$input", `${root}.models[${index}]`),
      ),
    );
    const referencedModelIds: Set<string> = new Set();
    environment.modelReferences.forEach((id: string, index: number): void => {
      const path: string = `${root}.modelReferences[${index}]`;
      if (modelIds.has(id))
        collector.push(
          "type",
          path,
          `runtime model reference "${id}" duplicates an environment-owned model`,
          id,
        );
      if (referencedModelIds.has(id))
        collector.push(
          "type",
          path,
          `runtime model reference "${id}" is duplicated`,
          id,
        );
      referencedModelIds.add(id);
    });

    const spaceIds: Set<string> = validateBuiltSpaces(
      environment,
      root,
      collector,
    );

    const elementIds: Set<string> = collectDeclaredIds(
      environment.elements,
      `${root}.elements`,
      "building element",
      collector,
    );
    environment.elements.forEach(
      (element: IAutoMovieBuiltElement, index: number): void => {
        const path: string = `${root}.elements[${index}]`;
        collector.nonEmpty(`${path}.kind`, element.kind, "building-element kind");
        if (element.parent !== null && !elementIds.has(element.parent))
          collector.push(
            "type",
            `${path}.parent`,
            `building-element parent "${element.parent}" does not resolve`,
            element.parent,
          );
        if (
          element.model !== null &&
          !modelIds.has(element.model) &&
          !referencedModelIds.has(element.model)
        )
          collector.push(
            "type",
            `${path}.model`,
            `building-element model "${element.model}" does not resolve`,
            element.model,
          );
        if (element.space !== null && !spaceIds.has(element.space))
          collector.push(
            "type",
            `${path}.space`,
            `building-element space "${element.space}" does not resolve`,
            element.space,
          );
        AutoMovieEngineValidation.validateTransformScalars({
          transform: element.transform,
          path: `${path}.transform`,
          label: "building-element transform",
          collector,
        });
      },
    );
    appendGraphCycles(
      environment.elements.map(
        (
          element: IAutoMovieBuiltElement,
          index: number,
        ): { id: string; links: string[]; path: string; value: unknown } => ({
          id: element.id,
          links: element.parent === null ? [] : [element.parent],
          path: `${root}.elements[${index}].parent`,
          value: element.parent,
        }),
      ),
      "building element hierarchy must be acyclic",
      collector,
    );

    const populationIds: Set<string> = new Set();
    (environment.populations ?? []).forEach(
      (population: IAutoMovieBuiltPopulation, index: number): void => {
        const path: string = `${root}.populations[${index}]`;
        if (populationIds.has(population.set.id))
          collector.push(
            "type",
            `${path}.set.id`,
            `population id "${population.set.id}" is duplicated`,
            population.set.id,
          );
        populationIds.add(population.set.id);
        if (!spaceIds.has(population.space))
          collector.push(
            "type",
            `${path}.space`,
            `population space "${population.space}" does not resolve`,
            population.space,
          );
        validateBuiltPopulation(population, path, collector);
      },
    );

    validateBuiltBuildings(environment, root, collector);

    const boundaries: IValidateBuiltEnvironmentBoundaries =
      validateBuiltBoundaries(
        environment,
        root,
        spaceIds,
        elementIds,
        collector,
      );
    // Which member already drives each element, across doors and runs alike.
    const driven: Map<string, string> = new Map();
    const hulls: Map<number, IAutoMoviePlanarPoint[]> = validateBuiltOpenings(
      environment,
      root,
      boundaries,
      elementIds,
      driven,
      collector,
    );

    collectDeclaredIds(
      environment.connectors,
      `${root}.connectors`,
      "connector",
      collector,
    );
    const firstConnectors: Map<string, IAutoMovieBuiltConnector> = new Map();
    for (const connector of environment.connectors)
      if (!firstConnectors.has(connector.id))
        firstConnectors.set(connector.id, connector);
    environment.connectors.forEach(
      (connector: IAutoMovieBuiltConnector, index: number): void => {
        const path: string = `${root}.connectors[${index}]`;
        if (!CONNECTOR_KINDS.includes(connector.kind))
          collector.push(
            "type",
            `${path}.kind`,
            `unknown connector kind "${String(connector.kind)}"`,
            connector.kind,
          );
        for (const endpoint of ["from", "to"] as const)
          if (!spaceIds.has(connector[endpoint]))
            collector.push(
              "type",
              `${path}.${endpoint}`,
              `connector ${endpoint} space "${connector[endpoint]}" does not resolve`,
              connector[endpoint],
            );
        if (connector.from === connector.to)
          collector.push(
            "type",
            `${path}.to`,
            "connector endpoints must be different logical spaces",
            connector.to,
          );
        if (connector.route.length < 2)
          collector.push(
            "range",
            `${path}.route`,
            `connector route needs at least 2 points, but had ${connector.route.length}`,
            connector.route.length,
          );
        validateBuiltConnectorShape(
          environment,
          connector,
          path,
          firstConnectors.get(connector.id) === connector,
          collector,
        );
        AutoMovieEngineValidation.validateDeclaredReferences(
          connector.elements,
          elementIds,
          `${path}.elements`,
          "building element",
          collector,
        );
        validateBuiltConnectorLandings(connector, path, spaceIds, collector);
        validateBuiltConnectorOperation({
          connector,
          path,
          elements: environment.elements,
          elementIds,
          driven,
          collector,
        });
      },
    );

    environment.surfaces.forEach(
      (entry: IAutoMovieBuiltSurface, index: number): void => {
        if (!spaceIds.has(entry.space))
          collector.push(
            "type",
            `${root}.surfaces[${index}].space`,
            `surface logical space "${entry.space}" does not resolve`,
            entry.space,
          );
      },
    );
    // The support space numbers its surfaces as a plain list; each one is the
    // `surface` field of the building's surface entry at the same index.
    appendNested(
      collector,
      AutoMovieEngineProductionValidation.validateSpace({
        space: {
          id: `${environment.id}-support`,
          surfaces: environment.surfaces.map(
            (entry: IAutoMovieBuiltSurface): IAutoMovieBuiltSurface["surface"] =>
              entry.surface,
          ),
          walkable: environment.walkable,
        },
      }),
      (path: string): string =>
        path.replace(
          /^\$input\.surfaces\[(\d+)\]/,
          "$input.surfaces[$1].surface",
        ),
    );

    if (
      !collector.items.some(
        (item: IAutoMovieConstraintViolation): boolean =>
          item.severity === "error",
      )
    ) {
      validateBuiltPanelFit(
        environment,
        root,
        boundaries.faces,
        hulls,
        collector,
      );
      validateBuiltCarriageService(environment, root, collector);
      validateBuiltStagedConfigurations(environment, root, collector);
    }

    return collector.toValidation();
  }

  /**
   * Validate the movable panels, named states, and hardware of one opening.
   *
   * An operated opening must name the element it fills, and declare at least
   * one panel and one state. Each panel needs a unique id, an element that
   * resolves and is the filling element or below it, a positive width and
   * height, and a valid travel by {@link validateBuiltTravelMotion}. No element
   * may be driven by two members of the whole work, because one element carries
   * one displacement: `driven` records which member already drives each element
   * across every opening and connector, and is updated here. Each state needs a
   * unique id and gives every panel exactly one value inside its travel, and
   * the current state must resolve. Hardware needs unique ids, a non-blank
   * kind, and an element that resolves when it names one. Findings are pushed
   * under `path`; an opening with no operation is skipped.
   *
   * @param props.opening Opening whose operation is checked.
   * @param props.path Violation path of the opening.
   * @param props.elements Every element of the work.
   * @param props.elementIds Declared element ids.
   * @param props.driven Which member already drives each element, updated.
   * @param props.collector Sink that receives the violations.
   */
  export function validateBuiltOpeningOperation(
    props: IAutoMovieValidateBuiltOpeningOperation.IProps,
  ): void {
    const {
      opening,
      path,
      collector,
    }: [
      {
        opening: IAutoMovieBuiltOpening;
        path: string;
        elements: readonly IAutoMovieBuiltElement[];
        elementIds: ReadonlySet<string>;
        driven: Map<string, string>;
      collector: IAutoMovieViolationAppendPositiveTextSink;
      },
    ][0] = props;
    const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
    if (operation === undefined) return;
    const base: string = `${path}.operation`;
    if (opening.fill === null)
      collector.push(
        "type",
        `${path}.fill`,
        `opening "${opening.id}" declares movable panels, so it must name the element they belong to`,
        null,
      );
    if (operation.panels.length === 0)
      collector.push(
        "range",
        `${base}.panels`,
        `opening "${opening.id}" declares an operation with no movable panel`,
        operation.panels.length,
      );
    collectDeclaredIds(operation.panels, `${base}.panels`, "panel", collector);
    const panels: Map<string, IAutoMovieMovablePanel> = new Map();
    for (const panel of operation.panels)
      if (!panels.has(panel.id)) panels.set(panel.id, panel);
    const owned: string[] = AutoMovieEngineBuiltEnvironment.elementSubtree(
      props.elements,
      opening.fill === null ? [] : [opening.fill],
    );
    operation.panels.forEach(
      (panel: IAutoMovieMovablePanel, index: number): void => {
        const panelPath: string = `${base}.panels[${index}]`;
        if (!props.elementIds.has(panel.element))
          collector.push(
            "type",
            `${panelPath}.element`,
            `panel element "${panel.element}" does not resolve`,
            panel.element,
          );
        else if (opening.fill !== null && !owned.includes(panel.element))
          collector.push(
            "type",
            `${panelPath}.element`,
            `panel element "${panel.element}" must be the filling element "${opening.fill}" of opening "${opening.id}" or descend from it`,
            panel.element,
          );
        // One element carries one displacement, so a second panel claiming it
        // would not add a degree of freedom: it would silently lose whichever
        // travel was written first.
        const already: string | undefined = props.driven.get(panel.element);
        if (already !== undefined)
          collector.push(
            "type",
            `${panelPath}.element`,
            `panel element "${panel.element}" is already driven by ${already}`,
            panel.element,
          );
        else
          props.driven.set(
            panel.element,
            `panel "${panel.id}" of opening "${opening.id}"`,
          );
        collector.positive(`${panelPath}.width`, panel.width, "panel width");
        collector.positive(`${panelPath}.height`, panel.height, "panel height");
        validateBuiltTravelMotion(
          panel.motion,
          `${panelPath}.motion`,
          "panel",
          collector,
        );
      },
    );
    if (operation.states.length === 0)
      collector.push(
        "range",
        `${base}.states`,
        `opening "${opening.id}" declares an operation with no named state`,
        operation.states.length,
      );
    collectDeclaredIds(
      operation.states,
      `${base}.states`,
      "operating state",
      collector,
    );
    operation.states.forEach(
      (state: IAutoMovieOperationState, index: number): void => {
        const statePath: string = `${base}.states[${index}]`;
        const seen: Set<string> = new Set();
        state.panels.forEach(
          (entry: IAutoMoviePanelValue, valueIndex: number): void => {
            const valuePath: string = `${statePath}.panels[${valueIndex}]`;
            const panel: IAutoMovieMovablePanel | undefined = panels.get(
              entry.panel,
            );
            if (panel === undefined)
              collector.push(
                "type",
                `${valuePath}.panel`,
                `operating state "${state.id}" drives unknown panel "${entry.panel}"`,
                entry.panel,
              );
            if (seen.has(entry.panel))
              collector.push(
                "type",
                `${valuePath}.panel`,
                `operating state "${state.id}" drives panel "${entry.panel}" twice`,
                entry.panel,
              );
            seen.add(entry.panel);
            if (panel === undefined) return;
            if (entry.value < panel.motion.min || entry.value > panel.motion.max)
              collector.push(
                "range",
                `${valuePath}.value`,
                `operating state "${state.id}" drives panel "${panel.id}" to ${entry.value}, outside its travel [${panel.motion.min}, ${panel.motion.max}]`,
                entry.value,
              );
          },
        );
        for (const panel of operation.panels)
          if (!seen.has(panel.id))
            collector.push(
              "type",
              `${statePath}.panels`,
              `operating state "${state.id}" gives panel "${panel.id}" no value`,
              panel.id,
            );
      },
    );
    if (
      !operation.states.some(
        (state: IAutoMovieOperationState): boolean =>
          state.id === operation.state,
      )
    )
      collector.push(
        "type",
        `${base}.state`,
        `current operating state "${operation.state}" does not resolve`,
        operation.state,
      );
    collectDeclaredIds(
      operation.hardware,
      `${base}.hardware`,
      "hardware",
      collector,
    );
    operation.hardware.forEach(
      (piece: IAutoMovieOpeningHardware, index: number): void => {
        const piecePath: string = `${base}.hardware[${index}]`;
        collector.nonEmpty(`${piecePath}.kind`, piece.kind, "hardware kind");
        if (piece.element !== null && !props.elementIds.has(piece.element))
          collector.push(
            "type",
            `${piecePath}.element`,
            `hardware element "${piece.element}" does not resolve`,
            piece.element,
          );
      },
    );
  }

  /**
   * Validate a building's openings: references, voids, operations and overlap.
   *
   * Each opening needs a unique id, a non-blank kind, a boundary that resolves,
   * and a fill element that resolves when it names one. A stated void must sit
   * on a boundary that declares a face, have at least 2 distinct finite corners
   * and one finite bulge in [-1, 1] per edge when bulges are stated, and its
   * arc-bounding hull from {@link outlineHull} must enclose area without
   * crossing itself and stay inside the host face's outline. The operation is
   * judged by {@link validateBuiltOpeningOperation} right after each opening's
   * void, sharing `driven` with the connectors. Finally, two usable voids on
   * one boundary may not share any point. Findings are pushed under
   * `<root>.openings`.
   *
   * @param environment Building whose openings are checked.
   * @param root Violation path of the building record, `$input`.
   * @param boundaries Declared boundary ids and the usable faces by boundary
   *   id.
   * @param elementIds Declared element ids.
   * @param driven Which member already drives each element, updated.
   * @param collector Sink that receives the violations.
   * @returns Every usable void hull by opening index, for the staged panel fit.
   */
  export function validateBuiltOpenings(
    environment: IAutoMovieBuiltEnvironment,
    root: string,
    boundaries: IAutoMovieBuiltBoundaryIndex,
    elementIds: ReadonlySet<string>,
    driven: Map<string, string>,
    collector: IAutoMovieViolationAppendSink.IPositiveTextItems,
  ): Map<number, IAutoMoviePlanarPoint[]> {
    collectDeclaredIds(
      environment.openings,
      `${root}.openings`,
      "opening",
      collector,
    );
    const declared: Map<string, IAutoMovieBuiltBoundary> = new Map();
    for (const boundary of environment.boundaries)
      if (!declared.has(boundary.id)) declared.set(boundary.id, boundary);
    const hulls: Map<number, IAutoMoviePlanarPoint[]> = new Map();
    environment.openings.forEach(
      (opening: IAutoMovieBuiltOpening, index: number): void => {
        const path: string = `${root}.openings[${index}]`;
        collector.nonEmpty(`${path}.kind`, opening.kind, "opening kind");
        if (!boundaries.ids.has(opening.boundary))
          collector.push(
            "type",
            `${path}.boundary`,
            `opening boundary "${opening.boundary}" does not resolve`,
            opening.boundary,
          );
        if (opening.fill !== null && !elementIds.has(opening.fill))
          collector.push(
            "type",
            `${path}.fill`,
            `opening fill element "${opening.fill}" does not resolve`,
            opening.fill,
          );
        const hull: IAutoMoviePlanarPoint[] | null = validateVoid(
          opening,
          path,
          declared.get(opening.boundary),
          boundaries.faces.get(opening.boundary),
          collector,
        );
        if (hull !== null) hulls.set(index, hull);
        validateBuiltOpeningOperation({
          opening,
          path,
          elements: environment.elements,
          elementIds,
          driven,
          collector,
        });
      },
    );
    // Position keys preserve distinct records even when their declared ids repeat.
    environment.openings.forEach(
      (opening: IAutoMovieBuiltOpening, index: number): void => {
        const hull: IAutoMoviePlanarPoint[] | undefined = hulls.get(index);
        if (hull === undefined) return;
        for (let other: number = 0; other < index; ++other) {
          const earlier: IAutoMovieBuiltOpening = environment.openings[other]!;
          const against: IAutoMoviePlanarPoint[] | undefined = hulls.get(other);
          if (
            against !== undefined &&
            earlier.boundary === opening.boundary &&
            AutoMovieEnginePlanarGeometry.polygonsOverlap(hull, against)
          )
            collector.push(
              "range",
              `${root}.openings[${index}].profile.outline`,
              `openings "${earlier.id}" and "${opening.id}" occupy the same part of boundary "${opening.boundary}"`,
              opening.profile!.outline,
            );
        }
      },
    );
    return hulls;
  }

  /**
   * Refuse a closed leaf that does not fit the void it fills.
   *
   * The leaf is measured where it actually rests, every member at zero travel,
   * projected into the host boundary's own frame, so a leaf and a void authored
   * in unrelated coordinates disagree here instead of at render time. Nothing
   * is said about a leaf smaller than its void: two leaves sharing one opening,
   * or a sash inside a frame, are ordinary designs, while a leaf larger than
   * its own hole is not a design at all.
   *
   * Only the two in-plane coordinates are compared. How far the leaf sits in
   * front of or behind the face is a design freedom, not an error: a leaf in a
   * rebate, a storm sash outside the frame, and a surface-mounted sliding leaf
   * all rest off the face's own plane on purpose.
   *
   * Containment is the same test a void gets against its face, so a leaf that
   * spans the notch of a concave void is refused even though each of its
   * corners is inside. The leaf is the `width` by `height` rectangle in its
   * element's local XY plane from the element origin. An opening without an
   * operation, a usable hull or a usable host face is skipped, because those
   * defects are reported on their own paths. Findings are pushed at each
   * refused panel's path.
   *
   * @param environment Building already free of validation errors.
   * @param root Violation path of the building record, `$input`.
   * @param faces Usable boundary faces by boundary id.
   * @param hulls Usable opening void hulls by opening index.
   * @param collector Sink that receives the violations.
   */
  export function validateBuiltPanelFit(
    environment: IAutoMovieBuiltEnvironment,
    root: string,
    faces: ReadonlyMap<string, IAutoMovieBoundaryFace>,
    hulls: ReadonlyMap<number, IAutoMoviePlanarPoint[]>,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const matrices: number[][] = AutoMovieEngineBuiltEnvironment.environmentWorldMatrices(
      environment,
      (): null => null,
    );
    environment.openings.forEach(
      (opening: IAutoMovieBuiltOpening, index: number): void => {
        const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
        const hull: IAutoMoviePlanarPoint[] | undefined = hulls.get(index);
        const face: IAutoMovieBoundaryFace | undefined = faces.get(
          opening.boundary,
        );
        if (operation === undefined || hull === undefined || face === undefined)
          return;
        const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
          face.rotation,
        );
        operation.panels.forEach(
          (panel: IAutoMovieMovablePanel, panelIndex: number): void => {
            const world: number[] =
              matrices[
                environment.elements.findIndex(
                  (element: IAutoMovieBuiltElement): boolean =>
                    element.id === panel.element,
                )
              ]!;
            const corners: IAutoMovieVector3[] = [
              { x: 0, y: 0, z: 0 },
              { x: panel.width, y: 0, z: 0 },
              { x: panel.width, y: panel.height, z: 0 },
              { x: 0, y: panel.height, z: 0 },
            ];
            const planar: IAutoMoviePlanarPoint[] = corners.map(
              (corner: IAutoMovieVector3): IAutoMoviePlanarPoint => {
                const local: IAutoMovieVector3 =
                  AutoMovieEngineQuaternion.rotateVector(
                    inverse,
                    AutoMovieEngineVector3.subtract(
                      AutoMovieEngineMatrix4.transformPoint(world, corner),
                      face.origin,
                    ),
                  );
                return { x: local.x, y: local.y };
              },
            );
            if (AutoMovieEnginePlanarGeometry.polygonInside(planar, hull) === false)
              collector.push(
                "range",
                `${root}.openings[${index}].operation.panels[${panelIndex}]`,
                `panel "${panel.id}" does not fit inside the void of opening "${opening.id}" when it rests closed`,
                { width: panel.width, height: panel.height },
              );
          },
        );
      },
    );
  }

  /**
   * Check exactly what a building owns about one population it stages.
   *
   * The whole instance-set design is the production builder's to validate, and
   * it validates it again when the lowered set reaches the world. What is
   * checked here is the subset a building record answers for on its own: the
   * prototype box, the slot count, and the placement law
   * `builtInstanceSetPlacementBounds` has to be total over, because a space
   * query that cannot bound a population it was handed would have to return
   * either a lie or nothing at all.
   *
   * Violations are pushed under `${path}.prototypeBounds` and `${path}.set`, so
   * `validateBuiltEnvironment` reports them at the population's own record path
   * and `builtInstanceSetPlacementBounds` at `$input`. The prototype box must
   * be finite and ordered on every axis. The set needs a positive integer
   * count, a finite anchor and heading, positive and ordered scale ranges,
   * finite and ordered rotation ranges, and a layout that is not `along-route`,
   * carries one finite unit-rotation positive-scale transform per slot when
   * explicit, a positive scatter radius, or positive integer rows, columns and
   * layers with positive spacing and a capacity of at least the count. Nothing
   * is thrown; every defect becomes one violation.
   *
   * @param population The set and its prototype box, as a building records
   *   them.
   * @param path Path prefix the violations are reported under.
   * @param collector Collector the violations are appended to.
   */
  export function validateBuiltPopulation(
    population: Pick<IAutoMovieBuiltPopulation, "set" | "prototypeBounds">,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    validatePrototypeBounds(
      population.prototypeBounds,
      `${path}.prototypeBounds`,
      collector,
    );
    validateSet(population.set, `${path}.set`, collector);
  }

  /**
   * Validate the logical spaces of a building and their hierarchy.
   *
   * Each space needs a unique id, a non-blank kind and a parent that resolves.
   * It states its volume at most once, as convex cells or as a closed shell
   * judged by {@link validateBuiltSpaceShell}, and a `fidelity` is either
   * `exact` or `faceted` and only allowed on a space that states a volume. Each
   * cell needs a unique id within its space and at least 4 planes, each with a
   * finite non-zero normal and a finite offset. The parent hierarchy must be
   * acyclic. Findings are pushed under `<root>.spaces`.
   *
   * @param environment Building whose spaces are checked.
   * @param root Violation path of the building, `$input`.
   * @param collector Sink that receives the violations.
   * @returns The declared space ids, for resolving references to spaces.
   */
  export function validateBuiltSpaces(
    environment: IAutoMovieBuiltEnvironment,
    root: string,
    collector: IAutoMovieViolationAppendTextSink,
  ): Set<string> {
    const spaceIds: Set<string> = collectDeclaredIds(
      environment.spaces,
      `${root}.spaces`,
      "logical space",
      collector,
    );
    environment.spaces.forEach(
      (space: IAutoMovieBuiltSpace, index: number): void => {
        const path: string = `${root}.spaces[${index}]`;
        collector.nonEmpty(`${path}.kind`, space.kind, "logical-space kind");
        if (space.parent !== null && !spaceIds.has(space.parent))
          collector.push(
            "type",
            `${path}.parent`,
            `logical-space parent "${space.parent}" does not resolve`,
            space.parent,
          );
        if (space.cells.length !== 0 && space.shell !== undefined)
          collector.push(
            "type",
            `${path}.shell`,
            "a logical space states its volume once: carry either convex cells or a boundary shell, not both",
            space.shell,
          );
        if (space.fidelity !== undefined) {
          if (space.fidelity !== "exact" && space.fidelity !== "faceted")
            collector.push(
              "type",
              `${path}.fidelity`,
              `logical-space fidelity must be "exact" or "faceted", but was ${String(space.fidelity)}`,
              space.fidelity,
            );
          else if (space.cells.length === 0 && space.shell === undefined)
            collector.push(
              "type",
              `${path}.fidelity`,
              "a logical space that states no volume has nothing for a fidelity to describe",
              space.fidelity,
            );
        }
        if (space.shell !== undefined)
          validateBuiltSpaceShell(space.shell, `${path}.shell`, collector);
        const cellIds: Set<string> = new Set();
        space.cells.forEach(
          (cell: IAutoMovieConvexSpaceCell, cellIndex: number): void => {
            const cellPath: string = `${path}.cells[${cellIndex}]`;
            if (cellIds.has(cell.id))
              collector.push(
                "type",
                `${cellPath}.id`,
                `space-cell id "${cell.id}" must be unique within logical space "${space.id}"`,
                cell.id,
              );
            cellIds.add(cell.id);
            if (cell.planes.length < 4)
              collector.push(
                "range",
                `${cellPath}.planes`,
                `a bounded convex cell needs at least 4 planes, but had ${cell.planes.length}`,
                cell.planes.length,
              );
            cell.planes.forEach(
              (
                plane: IAutoMovieConvexSpaceCell["planes"][number],
                planeIndex: number,
              ): void => {
                const planePath: string = `${cellPath}.planes[${planeIndex}]`;
                const length: number = AutoMovieEngineVector3.length(
                  plane.normal,
                );
                if (length <= PLANE_NORMAL_EPSILON)
                  collector.push(
                    "range",
                    `${planePath}.normal`,
                    "plane normal must have non-zero computed length",
                    plane.normal,
                  );
              },
            );
          },
        );
      },
    );
    appendGraphCycles(
      environment.spaces.map(
        (
          space: IAutoMovieBuiltSpace,
          index: number,
        ): { id: string; links: string[]; path: string; value: unknown } => ({
          id: space.id,
          links: space.parent === null ? [] : [space.parent],
          path: `${root}.spaces[${index}].parent`,
          value: space.parent,
        }),
      ),
      "logical space hierarchy must be acyclic",
      collector,
    );
    return spaceIds;
  }

  /**
   * Check shell indices, facet areas that are positive without overflow, paired
   * edges and positive signed volume.
   *
   * Indices must resolve, computed facet areas must be finite/non-negligible,
   * and each directed edge must appear once with its reverse once. Aggregate
   * computed signed volume must be finite/positive. Nothing is repaired. These
   * checks reject missing/duplicated edges and nonpositive global volume but do
   * not prove every disconnected component's orientation or exclude all
   * self-intersections. Containment's absolute solid-angle test is a separate
   * numerical policy.
   *
   * Vertices must be with at least four vertices and four whole triangles.
   * Vertex-component/count findings do not stop checking; bad triangle
   * count/index, unusable facet area or unmatched edge does. Findings can
   * therefore include a vertex-count finding plus one later structural
   * finding.
   *
   * @param shell Shell to check.
   * @param path Violation path of the shell, such as `$input.spaces[0].shell`.
   * @param collector Sink that receives the violations.
   */
  export function validateBuiltSpaceShell(
    shell: IAutoMovieSpaceShell,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    if (shell.vertices.length < 4)
      collector.push(
        "range",
        `${path}.vertices`,
        `a closed shell needs at least 4 vertices, but had ${shell.vertices.length}`,
        shell.vertices.length,
      );
    if (shell.triangles.length < 12 || shell.triangles.length % 3 !== 0) {
      collector.push(
        "range",
        `${path}.triangles`,
        `a closed shell needs at least 4 triangles as whole index triples, but had ${shell.triangles.length} indices`,
        shell.triangles.length,
      );
      return;
    }
    const bad: number = shell.triangles.findIndex(
      (index: number): boolean => index < 0 || index >= shell.vertices.length,
    );
    if (bad !== -1) {
      collector.push(
        "range",
        `${path}.triangles[${bad}]`,
        `shell triangle index must name one of the ${shell.vertices.length} vertices, but was ${shell.triangles[bad]}`,
        shell.triangles[bad],
      );
      return;
    }
    const edges: Map<string, number> = new Map();
    for (let face: number = 0; face < shell.triangles.length; face += 3) {
      const corners: number[] = [
        shell.triangles[face]!,
        shell.triangles[face + 1]!,
        shell.triangles[face + 2]!,
      ];
      const a: IAutoMovieVector3 = shell.vertices[corners[0]!]!;
      const b: IAutoMovieVector3 = shell.vertices[corners[1]!]!;
      const c: IAutoMovieVector3 = shell.vertices[corners[2]!]!;
      const area: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.cross(
          AutoMovieEngineVector3.subtract(b, a),
          AutoMovieEngineVector3.subtract(c, a),
        ),
      );
      // Cross products of finite vertices can overflow binary64.
      if (
        area <= FACET_AREA_EPSILON ||
        AutoMovieEngineMath.overflowsBinary64(area)
      ) {
        collector.push(
          "range",
          `${path}.triangles[${face}]`,
          `shell triangle ${face / 3} needs non-negligible area that does not overflow binary64`,
          corners,
        );
        return;
      }
      for (let corner: number = 0; corner < 3; ++corner) {
        const key: string = `${corners[corner]}>${corners[(corner + 1) % 3]}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    for (const [key, count] of edges)
      if (count !== 1 || edges.get(key.split(">").reverse().join(">")) !== 1) {
        collector.push(
          "type",
          `${path}.triangles`,
          `shell is not closed: directed edge ${key} is not matched by exactly one facet and one opposite facet`,
          key,
        );
        return;
      }
    const volume: number = AutoMovieEngineBuiltEnvironment.spaceShellVolume(
      shell,
    );
    if (volume <= 0 || AutoMovieEngineMath.overflowsBinary64(volume))
      collector.push(
        "range",
        `${path}.triangles`,
        "shell needs positive signed volume that does not overflow binary64: wind its facets counter-clockwise seen from outside the solid",
        volume,
      );
  }

  /**
   * Refuse a configuration the scene could not stage, in any state the record
   * names.
   *
   * A staged node is world TRS, so a composed hierarchy carrying shear cannot
   * be lowered without silently dropping it. Checking only the state the record
   * currently stands in would let a door pass shut and lie open: the same
   * revolute leaf below a non-uniformly scaled ancestor is a clean rigid frame
   * at rest and a sheared one a quarter turn later, and both the staged set and
   * the placement queries would answer with a decomposition that never
   * existed.
   *
   * Every element is checked in the current staging and reported at its own
   * `transform`. Then each non-current state of each opening and connector is
   * staged with every other member in its current state, and only the subtree
   * the state moves is re-checked, because a displacement rides down from the
   * element it drives and nothing above or beside it can change. A state that
   * shears any element is reported once, at the state's path, naming the first.
   * Operations whose moved subtrees overlap are also checked in every joint
   * assignment of their named states. Independent branches do not interact. A
   * matrix is sheared when recomposing its decomposition differs in the linear
   * basis by more than 1e-8 times max(1, that basis's largest absolute entry).
   * The unit floor gives tiny bases an absolute tolerance; translation cannot
   * enlarge it. Compositions that cannot be represented are refused by the same
   * gate.
   *
   * @param environment Building already free of validation errors.
   * @param root Violation path of the building record, `$input`.
   * @param collector Sink that receives the violations.
   */
  export function validateBuiltStagedConfigurations(
    environment: IAutoMovieBuiltEnvironment,
    root: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const base: number[][] =
      AutoMovieEngineBuiltEnvironment.environmentWorldMatrices(environment);
    environment.elements.forEach(
      (element: IAutoMovieBuiltElement, index: number): void => {
        if (cannotRepresentWorldTrs(base[index]!))
          collector.push(
            "type",
            `${root}.elements[${index}].transform`,
            `the composed hierarchy contains shear or coordinates that overflow binary64, ${SHEAR_ADVICE}`,
            element.transform,
          );
      },
    );
    /*
     * Report the first element one alternative state shears, if any.
     */
    function alternative(
      member: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector,
      state: string,
      moved: readonly string[],
      path: string,
    ): void {
      const matrices: number[][] = AutoMovieEngineBuiltEnvironment.environmentWorldMatrices(
        environment,
        (other: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector): string =>
          other === member ? state : other.operation!.state,
      );
      for (const id of AutoMovieEngineBuiltEnvironment.elementSubtree(environment.elements, moved))
        if (
          cannotRepresentWorldTrs(
            matrices[
              environment.elements.findIndex(
                (element: IAutoMovieBuiltElement): boolean => element.id === id,
              )
            ]!,
          )
        ) {
          collector.push(
            "type",
            path,
            `operating state "${state}" composes shear into element "${id}", ${SHEAR_ADVICE}`,
            state,
          );
          return;
        }
    }
    environment.openings.forEach(
      (opening: IAutoMovieBuiltOpening, index: number): void => {
        const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
        if (operation === undefined) return;
        operation.states.forEach(
          (state: IAutoMovieOperationState, stateIndex: number): void => {
            if (state.id !== operation.state)
              alternative(
                opening,
                state.id,
                operation.panels.map(
                  (panel: IAutoMovieMovablePanel): string => panel.element,
                ),
                `${root}.openings[${index}].operation.states[${stateIndex}]`,
              );
          },
        );
      },
    );
    environment.connectors.forEach(
      (connector: IAutoMovieBuiltConnector, index: number): void => {
        const operation: IAutoMovieBuiltConnector["operation"] =
          connector.operation;
        if (operation === undefined) return;
        operation.states.forEach(
          (state: IAutoMovieConnectorState, stateIndex: number): void => {
            if (state.id !== operation.state)
              alternative(
                connector,
                state.id,
                operation.carriages.map(
                  (carriage: IAutoMovieConnectorCarriage): string =>
                    carriage.element,
                ),
                `${root}.connectors[${index}].operation.states[${stateIndex}]`,
              );
          },
        );
      },
    );
    appendCombinedStateDefects(environment, root, collector);
  }

  /**
   * Validate the one degree of freedom a moving member travels on.
   *
   * The label names what is moving so the refusal reads as the author wrote it:
   * a door leaf and a lift car share this arithmetic, and a message that called
   * a car a panel would send its author looking through the openings for it.
   *
   * Axis components/computed length must be length above 1e-12, and a revolute
   * pivot finite. Rest-relative `min` must be at most zero, `max` finite and at
   * least zero, with `max > min`. Revolute span is capped at `2 * PI +
   * AutoMovieEngineFullTurnEpsilon` radians for the swept-envelope solver.
   * Prismatic values are metres and revolute values radians. Findings use
   * `path`.
   *
   * @param motion Travel to check.
   * @param path Violation path of the motion.
   * @param label What is moving, such as `panel` or `carriage`.
   * @param collector Sink that receives the violations.
   */
  export function validateBuiltTravelMotion(
    motion: IAutoMovieTravelMotion,
    path: string,
    label: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const length: number = AutoMovieEngineVector3.length(motion.axis);
    if (length <= AXIS_EPSILON)
      collector.push(
        "range",
        `${path}.axis`,
        `${label} travel axis must have non-zero computed length`,
        motion.axis,
      );
    if (motion.min > 0)
      collector.push(
        "range",
        `${path}.min`,
        `${label} travel is measured from its rest pose, so the lowest value must be <= 0, but was ${motion.min}`,
        motion.min,
      );
    if (motion.max < 0)
      collector.push(
        "range",
        `${path}.max`,
        `${label} travel is measured from its rest pose, so the highest value must be >= 0, but was ${motion.max}`,
        motion.max,
      );
    else if (motion.max <= motion.min)
      collector.push(
        "range",
        `${path}.max`,
        `a movable ${label} needs travel, but its range was [${motion.min}, ${motion.max}]`,
        motion.max,
      );
    else if (
      motion.kind === "revolute" &&
      motion.max - motion.min > 2 * Math.PI + AutoMovieEngineFullTurnEpsilon
    )
      collector.push(
        "range",
        `${path}.max`,
        `a turning ${label} may travel at most a full turn, but its range spanned ${motion.max - motion.min} radians`,
        motion.max,
      );
  }

  /**
   * Validate authored citations from a normalized design to its evidence.
   *
   * A citation may point at an unsettled reading on purpose: recording that a
   * wall was drawn where two centreline candidates disagree is exactly the
   * accountability this graph exists for. What it may not do is point at
   * nothing. A dangling document, a dangling candidate, or a blank rationale
   * each turn the citation into a decoration that survives the evidence it
   * claims to rest on.
   *
   * A citation also needs at least one candidate, and may cite each (subject,
   * document, candidate) once. A citation whose document does not resolve skips
   * candidate checks, while rationale blank checks still report findings.
   * Findings use `$input.evidence[i]` paths and nothing throws. Two references
   * sharing an id are merged into one candidate set here rather than refused;
   * the production builder reports that collision as
   * `design-reference-duplicate`.
   *
   * @param props.references Observed documents the citations may point at.
   * @param props.evidence Authored citations to judge.
   * @returns Success, or every violation found.
   */
  export function validateDesignEvidence(
    props: IAutoMovieValidateDesignEvidence.IProps,
  ): IAutoMovieValidation {
    const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    const root: string = "$input";
    const byDocument: Map<string, Set<string>> = new Map();
    for (const reference of props.references) {
      let ids: Set<string> | undefined = byDocument.get(reference.id);
      if (ids === undefined) {
        ids = new Set();
        byDocument.set(reference.id, ids);
      }
      for (const candidate of reference.candidates) ids.add(candidate.id);
    }
    const seen: Set<string> = new Set();
    props.evidence.forEach(
      (evidence: IAutoMovieDesignEvidence, index: number): void => {
        const path: string = `${root}.evidence[${index}]`;
        out.nonEmpty(
          `${path}.rationale`,
          evidence.rationale,
          "evidence rationale",
        );
        const candidates: Set<string> | undefined = byDocument.get(
          evidence.document,
        );
        if (candidates === undefined) {
          out.push(
            "type",
            `${path}.document`,
            `evidence document "${evidence.document}" does not resolve`,
            evidence.document,
          );
          return;
        }
        if (evidence.candidates.length === 0)
          out.push(
            "range",
            `${path}.candidates`,
            "an evidence citation must name at least one observed candidate",
            evidence.candidates,
          );
        evidence.candidates.forEach(
          (candidate: string, candidateIndex: number): void => {
            const candidatePath: string = `${path}.candidates[${candidateIndex}]`;
            if (!candidates.has(candidate))
              out.push(
                "type",
                candidatePath,
                `evidence candidate "${candidate}" does not resolve in document "${evidence.document}"`,
                candidate,
              );
            // Serialized as an array rather than joined with a separator: any
            // separator character an id could itself contain would let two
            // distinct citations collide on one key.
            const key: string = JSON.stringify([
              evidence.subject,
              evidence.document,
              candidate,
            ]);
            if (seen.has(key))
              out.push(
                "type",
                candidatePath,
                `evidence for "${evidence.subject}" repeats candidate "${candidate}"`,
                candidate,
              );
            seen.add(key);
          },
        );
      },
    );
    return out.toValidation();
  }

  /**
   * Validate one lineage record as a self-consistent phase, alternative, and
   * derivation graph.
   *
   * The record annotates identities other graphs own, so this validator checks
   * the annotation and never the building. What it refuses is exactly the set
   * of ways a lineage stops being able to answer its own questions: a
   * construction plan that requires itself, an alternative applying to a
   * revision nobody recorded, two edits of the same aspect inside one
   * alternative, a subject removed before it was ever installed, and a derived
   * artifact still stamping a superseded revision, reading imported bytes that
   * have since been replaced, or disagreeing with the inputs it was computed
   * from.
   *
   * Staleness is a refusal rather than a warning, which makes the order of a
   * rebake explicit: ask {@link designLineageImpact} what a change reaches while
   * the record still describes the outputs on disk, then move the revision or
   * the imported digest and the outputs together. A record caught mid-rebake is
   * invalid on purpose; the alternative is serving an output nobody can check.
   *
   * Lifecycle coverage is total by the same reasoning
   * {@link IAutoMovieDesignLifecycle} states: a subject with no lifecycle would
   * have to be given a default, and every available default asserts something
   * the author did not, either that the thing predates the work or that it
   * survives it.
   *
   * Comparison fairness is a validation rule rather than a convention. When two
   * alternatives of one decision both carry a derived artifact of the same
   * kind, those artifacts must share a lowering configuration and a phase,
   * because a comparison shot under two cameras compares the cameras. The
   * derived artifact rules are listed on {@link validateDesignLineageDerived}.
   *
   * Every digest must be a lowercase `sha256:` hex digest. Findings are
   * returned with `$input` paths and nothing throws; the lineage query
   * functions throw on the first finding instead. Host identities are not
   * checked here; {@link validateDesignLineageBinding} does that.
   *
   * @param props.lineage Lineage record to validate.
   * @returns Success, or every violation found.
   */
  export function validateDesignLineage(
    props: IAutoMovieValidateDesignLineage.IProps,
  ): IAutoMovieValidation {
    const lineage: IAutoMovieDesignLineage = props.lineage;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    if (lineage.version !== 1)
      out.push(
        "type",
        `${root}.version`,
        `design lineage schema version must be 1, but was ${lineage.version}`,
        lineage.version,
      );

    const subjectIds: Set<string> = collectDeclaredIds(
      lineage.subjects,
      `${root}.subjects`,
      "lineage subject",
      out,
    );
    lineage.subjects.forEach(
      (subject: IAutoMovieDesignSubject, index: number): void => {
        const path: string = `${root}.subjects[${index}]`;
        out.nonEmpty(`${path}.graph`, subject.graph, "lineage subject graph");
        if (
          subject.digest !== null &&
          !AutoMovieEngineSha256DigestPattern.test(subject.digest)
        )
          out.push(
            "type",
            `${path}.digest`,
            `lineage subject digest must be a lowercase "sha256:" hex digest, but was ${String(subject.digest)}`,
            subject.digest,
          );
      },
    );

    const revisionIds: Set<string> = collectDeclaredIds(
      lineage.revisions,
      `${root}.revisions`,
      "design revision",
      out,
    );
    if (lineage.revisions.length === 0)
      out.push(
        "range",
        `${root}.revisions`,
        "a design lineage must record at least one revision",
        lineage.revisions,
      );
    lineage.revisions.forEach(
      (revision: IAutoMovieDesignRevision, index: number): void => {
        const path: string = `${root}.revisions[${index}]`;
        if (revision.parent !== null && !revisionIds.has(revision.parent))
          out.push(
            "type",
            `${path}.parent`,
            `design revision parent "${revision.parent}" does not resolve`,
            revision.parent,
          );
        if (!AutoMovieEngineSha256DigestPattern.test(revision.digest))
          out.push(
            "type",
            `${path}.digest`,
            `design revision digest must be a lowercase "sha256:" hex digest, but was ${String(revision.digest)}`,
            revision.digest,
          );
      },
    );
    appendGraphCycles(
      lineage.revisions.map(
        (
          revision: IAutoMovieDesignRevision,
          index: number,
        ): { id: string; links: string[]; path: string; value: unknown } => {
          const links: string[] =
            revision.parent === null ? [] : [revision.parent];
          return {
            id: revision.id,
            links,
            path: `${root}.revisions[${index}].parent`,
            value: links,
          };
        },
      ),
      "design revision graph must be acyclic",
      out,
    );
    if (!revisionIds.has(lineage.head))
      out.push(
        "type",
        `${root}.head`,
        `design lineage head revision "${lineage.head}" does not resolve`,
        lineage.head,
      );

    const phaseIds: Set<string> = collectDeclaredIds(
      lineage.phases,
      `${root}.phases`,
      "construction phase",
      out,
    );
    lineage.phases.forEach(
      (phase: IAutoMovieDesignPhase, index: number): void => {
        const path: string = `${root}.phases[${index}]`;
        out.nonEmpty(`${path}.label`, phase.label, "construction phase label");
        AutoMovieEngineValidation.validateDeclaredReferences(
          phase.requires,
          phaseIds,
          `${path}.requires`,
          "construction phase",
          out,
        );
      },
    );
    appendGraphCycles(
      lineage.phases.map(
        (
          phase: IAutoMovieDesignPhase,
          index: number,
        ): { id: string; links: string[]; path: string; value: unknown } => ({
          id: phase.id,
          links: phase.requires,
          path: `${root}.phases[${index}].requires`,
          value: phase.requires,
        }),
      ),
      "construction phase graph must be acyclic",
      out,
    );
    const phasesById: Map<string, IAutoMovieDesignPhase> = new Map(
      lineage.phases.map(
        (phase: IAutoMovieDesignPhase): [string, IAutoMovieDesignPhase] => [
          phase.id,
          phase,
        ],
      ),
    );

    const covered: Set<string> = new Set();
    lineage.lifecycles.forEach(
      (lifecycle: IAutoMovieDesignLifecycle, index: number): void => {
        const path: string = `${root}.lifecycles[${index}]`;
        if (!subjectIds.has(lifecycle.subject))
          out.push(
            "type",
            `${path}.subject`,
            `lifecycle subject "${lifecycle.subject}" does not resolve`,
            lifecycle.subject,
          );
        if (covered.has(lifecycle.subject))
          out.push(
            "type",
            `${path}.subject`,
            `lifecycle subject "${lifecycle.subject}" already has a lifecycle`,
            lifecycle.subject,
          );
        covered.add(lifecycle.subject);
        for (const field of ["introducedIn", "removedIn"] as const) {
          const phase: string | null = lifecycle[field];
          if (phase !== null && !phaseIds.has(phase))
            out.push(
              "type",
              `${path}.${field}`,
              `lifecycle ${field} phase "${phase}" does not resolve`,
              phase,
            );
        }
        if (
          lifecycle.removedIn !== null &&
          lifecycle.introducedIn !== null &&
          phaseIds.has(lifecycle.removedIn) &&
          phaseIds.has(lifecycle.introducedIn) &&
          !phasesBefore(phasesById, lifecycle.removedIn).has(
            lifecycle.introducedIn,
          )
        )
          out.push(
            "type",
            `${path}.removedIn`,
            `lifecycle subject "${lifecycle.subject}" is removed in phase "${lifecycle.removedIn}", which does not follow its introducing phase "${lifecycle.introducedIn}"`,
            lifecycle.removedIn,
          );
      },
    );
    lineage.subjects.forEach(
      (subject: IAutoMovieDesignSubject, index: number): void => {
        if (!covered.has(subject.id))
          out.push(
            "type",
            `${root}.subjects[${index}].id`,
            `lineage subject "${subject.id}" declares no lifecycle; every declared identity needs exactly one`,
            subject.id,
          );
      },
    );

    const variantIds: Set<string> = collectDeclaredIds(
      lineage.variants,
      `${root}.variants`,
      "design variant",
      out,
    );
    const variantsById: Map<string, IAutoMovieDesignVariant> = new Map(
      lineage.variants.map(
        (variant: IAutoMovieDesignVariant): [string, IAutoMovieDesignVariant] => [
          variant.id,
          variant,
        ],
      ),
    );
    const changeIds: Set<string> = new Set();
    lineage.variants.forEach(
      (variant: IAutoMovieDesignVariant, index: number): void => {
        const path: string = `${root}.variants[${index}]`;
        out.nonEmpty(`${path}.label`, variant.label, "design variant label");
        if (!revisionIds.has(variant.base))
          out.push(
            "type",
            `${path}.base`,
            `design variant base revision "${variant.base}" does not resolve`,
            variant.base,
          );
        const edited: Set<string> = new Set();
        variant.changes.forEach(
          (change: IAutoMovieDesignChange, changeIndex: number): void => {
            const changePath: string = `${path}.changes[${changeIndex}]`;
            if (changeIds.has(change.id))
              out.push(
                "type",
                `${changePath}.id`,
                `design change id "${change.id}" must be unique`,
                change.id,
              );
            changeIds.add(change.id);
            if (!subjectIds.has(change.subject))
              out.push(
                "type",
                `${changePath}.subject`,
                `design change subject "${change.subject}" does not resolve`,
                change.subject,
              );
            out.nonEmpty(
              `${changePath}.aspect`,
              change.aspect,
              "design change aspect",
            );
            out.nonEmpty(
              `${changePath}.rationale`,
              change.rationale,
              "design change rationale",
            );
            // Serialized as an array: any separator an id could itself contain
            // would let two distinct (subject, aspect) pairs collide on one key.
            const key: string = JSON.stringify([change.subject, change.aspect]);
            if (edited.has(key))
              out.push(
                "type",
                `${changePath}.aspect`,
                `design variant "${variant.id}" changes aspect "${change.aspect}" of subject "${change.subject}" twice`,
                change.aspect,
              );
            edited.add(key);
          },
        );
      },
    );

    collectDeclaredIds(
      lineage.decisions,
      `${root}.decisions`,
      "design decision",
      out,
    );
    lineage.decisions.forEach(
      (decision: IAutoMovieDesignDecision, index: number): void => {
        const path: string = `${root}.decisions[${index}]`;
        out.nonEmpty(
          `${path}.question`,
          decision.question,
          "design decision question",
        );
        if (decision.options.length < 2)
          out.push(
            "range",
            `${path}.options`,
            `a design decision compares at least two alternatives, but cited ${decision.options.length}`,
            decision.options,
          );
        AutoMovieEngineValidation.validateDeclaredReferences(
          decision.options,
          variantIds,
          `${path}.options`,
          "design variant",
          out,
        );
        const bases: Set<string> = new Set();
        for (const option of decision.options) {
          const variant: IAutoMovieDesignVariant | undefined =
            variantsById.get(option);
          if (variant !== undefined) bases.add(variant.base);
        }
        if (bases.size > 1)
          out.push(
            "type",
            `${path}.options`,
            `design decision "${decision.id}" compares alternatives on ${bases.size} different base revisions; a comparison needs one common basis`,
            decision.options,
          );
        if (
          decision.selected !== null &&
          !decision.options.includes(decision.selected)
        )
          out.push(
            "type",
            `${path}.selected`,
            `design decision selection "${decision.selected}" is not one of the compared alternatives`,
            decision.selected,
          );
      },
    );

    validateDesignLineageDerived({
      lineage,
      subjectIds,
      phaseIds,
      variants: variantsById,
      root,
      out,
    });
    return out.toValidation();
  }

  /**
   * Check a lineage against the identities its host graphs actually publish.
   *
   * Self-consistency is not enough: a lineage annotates ids it does not own, so
   * a renamed wall leaves a phase plan quietly talking about nothing. The
   * caller hands over every stable id its graphs publish, which is why this
   * stays a separate function; binding lineage to one named graph would make it
   * useless to the next fold that lands.
   *
   * A host id absent from the lineage is not an error. Lineage is additive, and
   * a production may phase one wing and leave the rest unannotated. The
   * refusals run the other way: a declared subject that resolves to nothing,
   * and a derived artifact id that squats on a design identity.
   *
   * Ids are compared exactly. Findings are returned with
   * `$input.subjects[i].id` or `$input.derived[i].id` paths and nothing throws;
   * the lineage's own consistency is {@link validateDesignLineage}'s to check.
   *
   * @param props.lineage Lineage whose subjects and derived ids are checked.
   * @param props.known Every stable id the host graphs publish.
   * @returns Success, or every violation found.
   */
  export function validateDesignLineageBinding(
    props: IAutoMovieValidateDesignLineageBinding.IProps,
  ): IAutoMovieValidation {
    const lineage: IAutoMovieDesignLineage = props.lineage;
    const known: readonly string[] = props.known;
    const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    const root: string = "$input";
    const published: Set<string> = new Set(known);
    lineage.subjects.forEach(
      (subject: IAutoMovieDesignSubject, index: number): void => {
        if (!published.has(subject.id))
          out.push(
            "type",
            `${root}.subjects[${index}].id`,
            `lineage subject "${subject.id}" resolves to no published identity`,
            subject.id,
          );
      },
    );
    lineage.derived.forEach(
      (artifact: IAutoMovieDerivedArtifact, index: number): void => {
        if (published.has(artifact.id))
          out.push(
            "type",
            `${root}.derived[${index}].id`,
            `derived artifact "${artifact.id}" collides with a published design identity`,
            artifact.id,
          );
      },
    );
    return out.toValidation();
  }

  /**
   * Validate the derived artifacts of one design lineage: their identity, their
   * freshness, and the fairness of every comparison they take part in.
   *
   * Each artifact needs a unique id that is not a subject's, a non-blank kind,
   * at least one input naming a subject or another artifact once, and lowercase
   * `sha256:` digests for its bytes and its configuration. It is stale, and
   * refused, when its stamp names a revision other than `head`, an unknown
   * variant, a variant based on another revision, or an unknown phase; when an
   * input artifact was stamped differently; when it reads an input subject
   * carrying imported bytes without citing exactly that subject's current
   * digest once; or when it cites bytes of a subject that is not such an input.
   * The input graph must be acyclic. Within one decision, two artifacts of the
   * same kind stamped with that decision's alternatives must share a
   * configuration and a phase, because a comparison shot under two cameras
   * compares the cameras.
   *
   * Findings are pushed to `out` with `<root>.derived[i]` paths, in artifact
   * order and then decision order for the fairness check; nothing throws.
   *
   * @param props.lineage Lineage whose `derived` list is judged.
   * @param props.subjectIds Declared subject ids, which artifact ids must
   *   avoid.
   * @param props.phaseIds Declared construction phase ids.
   * @param props.variants Declared variants by id.
   * @param props.root Violation path of the lineage itself.
   * @param props.out Sink that receives the violations.
   */
  export function validateDesignLineageDerived(
    props: IAutoMovieValidateDesignLineageDerived.IProps,
  ): void {
    const {
      lineage,
      subjectIds,
      phaseIds,
      variants,
      root,
      out,
    }: [
      {
        lineage: IAutoMovieDesignLineage;
        subjectIds: ReadonlySet<string>;
        phaseIds: ReadonlySet<string>;
        variants: ReadonlyMap<string, IAutoMovieDesignVariant>;
        root: string;
        out: IAutoMovieViolationAppendTextSink;
      },
    ][0] = props;
    const derivedIds: Set<string> = collectDeclaredIds(
      lineage.derived,
      `${root}.derived`,
      "derived artifact",
      out,
    );
    const stampable: Set<string> = new Set([...subjectIds, ...derivedIds]);
    const derivedById: Map<string, IAutoMovieDerivedArtifact> = new Map(
      lineage.derived.map(
        (
          artifact: IAutoMovieDerivedArtifact,
        ): [string, IAutoMovieDerivedArtifact] => [artifact.id, artifact],
      ),
    );
    const subjectBytes: Map<string, string> = new Map();
    for (const subject of lineage.subjects)
      if (subject.digest !== null) subjectBytes.set(subject.id, subject.digest);

    lineage.derived.forEach(
      (artifact: IAutoMovieDerivedArtifact, index: number): void => {
        const path: string = `${root}.derived[${index}]`;
        if (subjectIds.has(artifact.id))
          out.push(
            "type",
            `${path}.id`,
            `derived artifact id "${artifact.id}" collides with a declared subject identity`,
            artifact.id,
          );
        out.nonEmpty(`${path}.kind`, artifact.kind, "derived artifact kind");
        if (artifact.inputs.length === 0)
          out.push(
            "range",
            `${path}.inputs`,
            "a derived artifact must cite at least one input identity",
            artifact.inputs,
          );
        AutoMovieEngineValidation.validateDeclaredReferences(
          artifact.inputs,
          stampable,
          `${path}.inputs`,
          "lineage identity",
          out,
        );
        if (!AutoMovieEngineSha256DigestPattern.test(artifact.digest))
          out.push(
            "type",
            `${path}.digest`,
            `derived artifact digest must be a lowercase "sha256:" hex digest, but was ${String(artifact.digest)}`,
            artifact.digest,
          );
        if (
          !AutoMovieEngineSha256DigestPattern.test(artifact.stamp.configuration)
        )
          out.push(
            "type",
            `${path}.stamp.configuration`,
            `derived artifact configuration digest must be a lowercase "sha256:" hex digest, but was ${String(artifact.stamp.configuration)}`,
            artifact.stamp.configuration,
          );
        if (artifact.stamp.revision !== lineage.head)
          out.push(
            "type",
            `${path}.stamp.revision`,
            `derived artifact "${artifact.id}" is stale: it stamps revision "${artifact.stamp.revision}" while the work is on "${lineage.head}"`,
            artifact.stamp.revision,
          );
        if (artifact.stamp.variant !== null) {
          const variant: IAutoMovieDesignVariant | undefined = variants.get(
            artifact.stamp.variant,
          );
          if (variant === undefined)
            out.push(
              "type",
              `${path}.stamp.variant`,
              `derived artifact variant "${artifact.stamp.variant}" does not resolve`,
              artifact.stamp.variant,
            );
          else if (variant.base !== artifact.stamp.revision)
            out.push(
              "type",
              `${path}.stamp.variant`,
              `derived artifact "${artifact.id}" applies variant "${variant.id}" of revision "${variant.base}" to revision "${artifact.stamp.revision}"`,
              artifact.stamp.variant,
            );
        }
        if (artifact.stamp.phase !== null && !phaseIds.has(artifact.stamp.phase))
          out.push(
            "type",
            `${path}.stamp.phase`,
            `derived artifact phase "${artifact.stamp.phase}" does not resolve`,
            artifact.stamp.phase,
          );
        artifact.inputs.forEach((input: string, inputIndex: number): void => {
          const upstream: IAutoMovieDerivedArtifact | undefined =
            derivedById.get(input);
          if (
            upstream !== undefined &&
            !sameStamp(upstream.stamp, artifact.stamp)
          )
            out.push(
              "type",
              `${path}.inputs[${inputIndex}]`,
              `derived artifact "${artifact.id}" is stale against input "${input}", which was computed under a different revision, variant, phase, or configuration`,
              input,
            );
        });
        appendCitationDefects(artifact, subjectBytes, path, out);
      },
    );
    appendGraphCycles(
      lineage.derived.map(
        (
          artifact: IAutoMovieDerivedArtifact,
          index: number,
        ): { id: string; links: string[]; path: string; value: unknown } => ({
          id: artifact.id,
          links: artifact.inputs,
          path: `${root}.derived[${index}].inputs`,
          value: artifact.inputs,
        }),
      ),
      "derived artifact graph must be acyclic",
      out,
    );

    for (const decision of lineage.decisions) {
      const options: Set<string> = new Set(decision.options);
      const seen: Map<string, IValidateDesignLineageDerivedSeenEntry> = new Map();
      lineage.derived.forEach(
        (artifact: IAutoMovieDerivedArtifact, artifactIndex: number): void => {
          if (
            artifact.stamp.variant === null ||
            !options.has(artifact.stamp.variant)
          )
            return;
          const previous: IValidateDesignLineageDerivedPrevious | undefined =
            seen.get(artifact.kind);
          if (previous === undefined)
            seen.set(artifact.kind, {
              configuration: artifact.stamp.configuration,
              phase: artifact.stamp.phase,
            });
          else if (
            previous.configuration !== artifact.stamp.configuration ||
            previous.phase !== artifact.stamp.phase
          )
            out.push(
              "type",
              `${root}.derived[${artifactIndex}].stamp`,
              `derived artifact "${artifact.id}" compares alternatives of decision "${decision.id}" under a different configuration or phase than another "${artifact.kind}" artifact of the same decision`,
              artifact.stamp,
            );
        },
      );
    }
  }

  /**
   * Validate one observed design reference as evidence.
   *
   * The record is checked as a self-consistent observation, never as a design:
   * a frame states how its own units are read, a primitive states what was on
   * the sheet, a candidate states one proposed meaning, and an issue states
   * what is still undecided. The validator's whole job is to keep those four
   * layers from collapsing into each other, because the moment an observation
   * is allowed to carry a conclusion, the design source of truth has been
   * silently replaced.
   *
   * So it refuses a candidate that cites a primitive nobody saw, an issue about
   * nothing, an analysis that claims `observed` while producing no reading, and
   * a non-observed analysis without a non-blank reason. Extra runtime
   * properties on non-observed analysis objects are not inspected. It also
   * refuses a settled scale that names no recorded candidate: an unknown scale
   * is a fact about the drawing, and inventing one is how a plan image turns
   * into metres nobody measured.
   *
   * The same principle binds an analysis to the one frame it says it read: a
   * candidate built from marks on another sheet was not produced by this
   * reading, and filing it here would let a section's geometry inherit a plan's
   * scale. Correlating two sheets is the authored building's job, through
   * evidence that may cite any candidate of any document.
   *
   * Observed points are in frame units and must lie within the frame's `bounds`
   * (0 to width, 0 to height); each primitive family has its own point-count
   * bounds, and only `text` and `level-marker` carry literal text. Frames are
   * judged by {@link validateDesignSourceFrame}. Every id is unique, the digest
   * is a lowercase `sha256:` hex digest, and the media is a supported type.
   * Findings are returned with `$input` paths and nothing throws; the asset
   * bytes behind `digest` are not read here.
   *
   * @param props.reference Observed design reference to validate.
   * @returns Success, or every violation found.
   */
  export function validateDesignReference(
    props: IAutoMovieValidateDesignReference.IProps,
  ): IAutoMovieValidation {
    const reference: IAutoMovieDesignReference = props.reference;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    out.nonEmpty(`${root}.asset`, reference.asset, "design reference asset");
    if (!AutoMovieEngineSha256DigestPattern.test(reference.digest))
      out.push(
        "type",
        `${root}.digest`,
        `design reference digest must be a lowercase "sha256:" hex digest, but was ${reference.digest}`,
        reference.digest,
      );

    if (reference.frames.length === 0)
      out.push(
        "range",
        `${root}.frames`,
        "a design reference must read at least one frame",
        reference.frames,
      );
    const frameIds: Set<string> = collectDeclaredIds(
      reference.frames,
      `${root}.frames`,
      "source frame",
      out,
    );
    reference.frames.forEach(
      (frame: IAutoMovieDesignSourceFrame, index: number): void =>
        validateDesignSourceFrame(frame, `${root}.frames[${index}]`, out),
    );

    const framesById: Map<string, IAutoMovieDesignSourceFrame> = new Map(
      reference.frames.map(
        (
          frame: IAutoMovieDesignSourceFrame,
        ): [string, IAutoMovieDesignSourceFrame] => [frame.id, frame],
      ),
    );
    const frameOfPrimitive: Map<string, string> = new Map(
      reference.primitives.map(
        (primitive: IAutoMovieObservedPrimitive): [string, string] => [
          primitive.id,
          primitive.frame,
        ],
      ),
    );
    const primitiveIds: Set<string> = collectDeclaredIds(
      reference.primitives,
      `${root}.primitives`,
      "observed primitive",
      out,
    );
    reference.primitives.forEach(
      (primitive: IAutoMovieObservedPrimitive, index: number): void =>
        validatePrimitive(
          primitive,
          framesById.get(primitive.frame),
          `${root}.primitives[${index}]`,
          out,
        ),
    );

    const issueIds: Set<string> = collectDeclaredIds(
      reference.issues,
      `${root}.issues`,
      "design issue",
      out,
    );
    const candidateIds: Set<string> = collectDeclaredIds(
      reference.candidates,
      `${root}.candidates`,
      "observed candidate",
      out,
    );
    const candidatesById: Map<string, IAutoMovieObservedCandidate> = new Map(
      reference.candidates.map(
        (
          candidate: IAutoMovieObservedCandidate,
        ): [string, IAutoMovieObservedCandidate] => [candidate.id, candidate],
      ),
    );

    reference.candidates.forEach(
      (candidate: IAutoMovieObservedCandidate, index: number): void => {
        const path: string = `${root}.candidates[${index}]`;
        out.nonEmpty(
          `${path}.semantic`,
          candidate.semantic,
          "candidate semantic",
        );
        if (candidate.primitives.length === 0)
          out.push(
            "range",
            `${path}.primitives`,
            "an observed candidate must read at least one primitive",
            candidate.primitives,
          );
        AutoMovieEngineValidation.validateDeclaredReferences(
          candidate.primitives,
          primitiveIds,
          `${path}.primitives`,
          "observed primitive",
          out,
        );
        out.range(
          `${path}.confidence`,
          candidate.confidence,
          0,
          1,
          "candidate confidence",
        );
        const alternativesSeen: Set<string> = new Set();
        candidate.alternatives.forEach(
          (alternative: string, alternativeIndex: number): void => {
            const alternativePath: string = `${path}.alternatives[${alternativeIndex}]`;
            if (!candidateIds.has(alternative))
              out.push(
                "type",
                alternativePath,
                `alternative candidate "${alternative}" does not resolve`,
                alternative,
              );
            if (alternative === candidate.id)
              out.push(
                "type",
                alternativePath,
                `candidate "${candidate.id}" cannot be its own alternative`,
                alternative,
              );
            // A rival listed twice turns one disagreement into two. The list is
            // also read back verbatim when a promotion explains what it withheld,
            // so the repeat resurfaces as a refusal naming the same candidate
            // twice.
            if (alternativesSeen.has(alternative))
              out.push(
                "type",
                alternativePath,
                `alternative candidate "${alternative}" is duplicated`,
                alternative,
              );
            alternativesSeen.add(alternative);
          },
        );
        AutoMovieEngineValidation.validateDeclaredReferences(
          candidate.issues,
          issueIds,
          `${path}.issues`,
          "design issue",
          out,
        );
      },
    );

    reference.issues.forEach(
      (issue: IAutoMovieDesignIssue, index: number): void =>
        validateIssue(
          issue,
          primitiveIds,
          candidateIds,
          `${root}.issues[${index}]`,
          out,
        ),
    );

    collectDeclaredIds(
      reference.analyses,
      `${root}.analyses`,
      "design analysis",
      out,
    );
    const claimed: Map<string, string> = new Map();
    reference.analyses.forEach(
      (analysis: IAutoMovieDesignAnalysis, index: number): void => {
        const path: string = `${root}.analyses[${index}]`;
        out.nonEmpty(`${path}.subject`, analysis.subject, "analysis subject");
        if (!frameIds.has(analysis.frame))
          out.push(
            "type",
            `${path}.frame`,
            `design analysis frame "${analysis.frame}" does not resolve`,
            analysis.frame,
          );
        const outcome: IAutoMovieDesignAnalysis["outcome"] = analysis.outcome;
        if (outcome.success) {
          if (outcome.candidates.length === 0)
            out.push(
              "range",
              `${path}.outcome.candidates`,
              'an "observed" analysis must carry at least one candidate; report an empty reading as "not-run" or "unsupported"',
              outcome.candidates,
            );
          outcome.candidates.forEach(
            (candidate: string, candidateIndex: number): void => {
              const candidatePath: string = `${path}.outcome.candidates[${candidateIndex}]`;
              if (!candidateIds.has(candidate))
                out.push(
                  "type",
                  candidatePath,
                  `analysis candidate "${candidate}" does not resolve`,
                  candidate,
                );
              // An analysis reads ONE frame, so a candidate it claims to have
              // produced cannot be built from marks on another sheet. Without
              // this, `frame` is decorative for an `observed` analysis, and a
              // reading taken off a section can be filed under the plan whose
              // scale it never had.
              const read: IAutoMovieObservedCandidate | undefined =
                candidatesById.get(candidate);
              if (read !== undefined && frameIds.has(analysis.frame)) {
                const foreign: Set<string> = new Set();
                for (const id of read.primitives) {
                  const frame: string | undefined = frameOfPrimitive.get(id);
                  if (frame !== undefined && frame !== analysis.frame)
                    foreign.add(frame);
                }
                if (foreign.size > 0)
                  out.push(
                    "type",
                    candidatePath,
                    `analysis "${analysis.id}" read frame "${analysis.frame}", but candidate "${candidate}" is built from marks on ${[...foreign].join(", ")}; cite readings across sheets from the building source instead`,
                    candidate,
                  );
              }
              const prior: string | undefined = claimed.get(candidate);
              if (prior === analysis.id)
                out.push(
                  "type",
                  candidatePath,
                  `analysis "${analysis.id}" names candidate "${candidate}" more than once`,
                  candidate,
                );
              else if (prior !== undefined)
                out.push(
                  "type",
                  candidatePath,
                  `candidate "${candidate}" is already produced by analysis "${prior}"`,
                  candidate,
                );
              else claimed.set(candidate, analysis.id);
            },
          );
        } else
          out.nonEmpty(
            `${path}.outcome.reason`,
            outcome.reason,
            `a "${outcome.type}" analysis reason`,
          );
      },
    );

    return out.toValidation();
  }

  /**
   * Validate how one source frame of an observed design reference is read.
   *
   * A frame states its own sheet: a known view, a whole page number from 1, a
   * null or non-blank level, a finite positive width and height, and an anchor
   * inside those bounds. Its scale readings need unique ids, a finite positive
   * `metersPerUnit`, a confidence in [0, 1] and a non-blank basis, and a
   * settled `scale` must name one of them; leaving it null is how an unknown
   * scale is recorded. `axisX`, `axisY`, `up` and a present `north` must be
   * finite non-zero directions, `axisX` and `axisY` must not be parallel, the
   * origin must be and a present transform must have finite components, a unit
   * rotation and a positive scale. Every finding is pushed to `collector` under
   * `path`; nothing throws.
   *
   * @param frame Frame to validate.
   * @param path Violation path of the frame, such as `$input.frames[0]`.
   * @param collector Sink that receives the violations.
   */
  export function validateDesignSourceFrame(
    frame: IAutoMovieDesignSourceFrame,
    path: string,
    collector: IAutoMovieViolationAppendSink.IDirectionRangeRotationText,
  ): void {
    if (frame.page < 1)
      collector.push(
        "range",
        `${path}.page`,
        `source frame page must be >= 1, but was ${frame.page}`,
        frame.page,
      );
    if (frame.level !== null && frame.level.trim() === "")
      collector.push(
        "type",
        `${path}.level`,
        "source frame level must be null or non-blank",
        frame.level,
      );
    for (const axis of ["width", "height"] as const)
      if (frame.bounds[axis] <= 0)
        collector.push(
          "range",
          `${path}.bounds.${axis}`,
          `source frame ${axis} must be > 0, but was ${frame.bounds[axis]}`,
          frame.bounds[axis],
        );
    for (const axis of ["x", "y"] as const) {
      const limit: number =
        axis === "x" ? frame.bounds.width : frame.bounds.height;
      const value: number = frame.anchor[axis];
      if (value < 0 || value > limit)
        collector.push(
          "range",
          `${path}.anchor.${axis}`,
          `source frame anchor ${axis} must lie inside the frame bounds, but was ${value}`,
          value,
        );
    }
    const scaleIds: Set<string> = collectDeclaredIds(
      frame.scaleCandidates,
      `${path}.scaleCandidates`,
      "scale candidate",
      collector,
    );
    frame.scaleCandidates.forEach(
      (candidate: IAutoMovieDesignScaleCandidate, index: number): void => {
        const candidatePath: string = `${path}.scaleCandidates[${index}]`;
        if (candidate.metersPerUnit <= 0)
          collector.push(
            "range",
            `${candidatePath}.metersPerUnit`,
            `scale candidate metersPerUnit must be > 0, but was ${candidate.metersPerUnit}`,
            candidate.metersPerUnit,
          );
        collector.range(
          `${candidatePath}.confidence`,
          candidate.confidence,
          0,
          1,
          "scale candidate confidence",
        );
        collector.nonEmpty(
          `${candidatePath}.basis`,
          candidate.basis,
          "scale basis",
        );
      },
    );
    if (frame.scale !== null && !scaleIds.has(frame.scale))
      collector.push(
        "type",
        `${path}.scale`,
        `settled scale "${frame.scale}" names no recorded scale candidate; leave it null while the scale is unknown`,
        frame.scale,
      );
    collector.direction(`${path}.axisX`, frame.axisX, "frame x axis");
    collector.direction(`${path}.axisY`, frame.axisY, "frame y axis");
    collector.direction(`${path}.up`, frame.up, "frame up");
    if (frame.north !== null)
      collector.direction(`${path}.north`, frame.north, "frame north");
    const axisXLength: number = Math.hypot(
      frame.axisX.x,
      frame.axisX.y,
      frame.axisX.z,
    );
    const axisYLength: number = Math.hypot(
      frame.axisY.x,
      frame.axisY.y,
      frame.axisY.z,
    );
    if (
      axisXLength > VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON &&
      axisYLength > VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON &&
      Math.abs(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.scale(frame.axisX, 1 / axisXLength),
          AutoMovieEngineVector3.scale(frame.axisY, 1 / axisYLength),
        ),
      ) >
        1 - VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON
    )
      collector.push(
        "type",
        `${path}.axisY`,
        "frame x and y axes must span a plane, but they are parallel",
        frame.axisY,
      );
    if (frame.transform !== null)
      AutoMovieEngineValidation.validateTransformScalars({
        transform: frame.transform,
        path: `${path}.transform`,
        label: "source frame transform",
        collector,
      });
  }

  /**
   * Validate authored generation metadata beside a supplied output-digest
   * identity.
   *
   * A record claiming reproducibility must carry a seed, while a seed beside a
   * false reproducibility claim produces a consistency warning. Presence is
   * evidence that the field was recorded; this gate invokes no provider and
   * proves neither replay nor whether the output was externally served.
   *
   * A seed must lie within ±(2^53-1), so adjacent integer identities survive
   * JSON-number transport; a larger magnitude is refused before the
   * presence/warning rules. The actual provider's seed domain remains outside
   * this metadata gate.
   *
   * Provider and model must be non-blank, a present prompt non-blank, and both
   * digests lowercase `sha256:` hex. A supplied digest must equal outputDigest.
   * Findings use `$input` paths; an irreproducible seed is a non-blocking
   * warning. Input slots, including holes, are visited by index and checked for
   * nonblank strings without resolving paths. Non-throwing collection assumes
   * the declared acquisition/container and string shapes; malformed runtime
   * containers can throw before findings are returned.
   *
   * @param props.acquisition Generation identity recorded for one set of bytes.
   * @param props.digest Digest the bytes must still have, or null when
   *   replaced.
   * @returns Success, possibly with the seed warning, or every violation found.
   */
  export function validateGeneratedAcquisition(
    props: IAutoMovieValidateGeneratedAcquisition.IProps,
  ): IAutoMovieValidation {
    const acquisition: IAutoMovieGeneratedAcquisition = props.acquisition;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";
    out.nonEmpty(
      `${root}.provider`,
      acquisition.provider,
      "generator provider",
    );
    out.nonEmpty(`${root}.model`, acquisition.model, "generator model");
    if (acquisition.prompt !== null && acquisition.prompt.trim() === "")
      out.push(
        "type",
        `${root}.prompt`,
        "generator prompt must be null or non-blank",
        acquisition.prompt,
      );
    for (const key of ["promptDigest", "outputDigest"] as const)
      if (!AutoMovieEngineSha256DigestPattern.test(acquisition[key]))
        out.push(
          "type",
          `${root}.${key}`,
          `${key} must be a lowercase "sha256:" hex digest, but was ${String(acquisition[key])}`,
          acquisition[key],
        );
    for (let index: number = 0; index < acquisition.inputs.length; ++index) {
      const input: string | undefined = acquisition.inputs[index];
      if (input === undefined) {
        out.push(
          "type",
          `${root}.inputs[${index}]`,
          "a resident generator input slot must contain its declared path",
          input,
        );
        continue;
      }
      out.nonEmpty(
        `${root}.inputs[${index}]`,
        input,
        "generator input asset path",
      );
    }
    if (props.digest !== null && acquisition.outputDigest !== props.digest)
      out.push(
        "type",
        `${root}.outputDigest`,
        `generated output digest ${acquisition.outputDigest} does not match the current bytes ${props.digest}`,
        acquisition.outputDigest,
      );
    if (
      acquisition.seed !== null &&
      Math.abs(acquisition.seed) > Number.MAX_SAFE_INTEGER
    )
      out.push(
        "range",
        `${root}.seed`,
        `a recorded seed must lie within the exact integer range a provider could have used, but was ${acquisition.seed}`,
        acquisition.seed,
      );
    else if (acquisition.reproducible && acquisition.seed === null)
      out.push(
        "type",
        `${root}.seed`,
        "a reproducible generation must record the seed that reproduces it",
        acquisition.seed,
      );
    else if (!acquisition.reproducible && acquisition.seed !== null)
      out.warn(
        "type",
        `${root}.seed`,
        "a seed recorded against an irreproducible generation is not a replay handle",
        acquisition.seed,
      );
    return out.toValidation();
  }
}

/*
 * The extreme projections of a polygon in metres on a unit axis.
 */
interface IProjectionInterval {
  /*
   * Smallest projected coordinate.
   */
  readonly min: number;

  /*
   * Largest projected coordinate.
   */
  readonly max: number;
}

/*
 * Append the pair findings one neighbouring pair raises.
 */
function judgePair(
  pattern: IAutoMovieSurfacePattern,
  placement: IAutoMoviePatternPlacement,
  other: IAutoMoviePatternPlacement,
  findings: IAutoMoviePatternFinding[],
): void {
  const gap: number = separation(placement.outline, other.outline);
  if (gap < -LENGTH_EPSILON) {
    findings.push({
      kind: "module-overlap",
      occurrences: [placement.id, other.id],
      measured: gap,
      limit: 0,
      detail: `occurrences "${placement.id}" and "${other.id}" overlap by ${-gap} m instead of leaving a joint`,
    });
    return;
  }
  if (gap > pattern.adjacency + LENGTH_EPSILON) return;
  if (Math.abs(gap - pattern.joint) > pattern.jointTolerance + LENGTH_EPSILON)
    findings.push({
      kind: "joint-deviation",
      occurrences: [placement.id, other.id],
      measured: gap,
      limit: pattern.joint,
      detail: `occurrences "${placement.id}" and "${other.id}" are ${gap} m apart, off the ${pattern.joint} m joint by more than the ${pattern.jointTolerance} m tolerance`,
    });
  if (pattern.grainToleranceDeg === null) return;
  const deviation: number = grainDeviation(placement.grainDeg, other.grainDeg);
  if (deviation > pattern.grainToleranceDeg + LENGTH_EPSILON)
    findings.push({
      kind: "grain-break",
      occurrences: [placement.id, other.id],
      measured: deviation,
      limit: pattern.grainToleranceDeg,
      detail: `neighbouring occurrences "${placement.id}" and "${other.id}" run their grain ${deviation}° apart, above the ${pattern.grainToleranceDeg}° tolerance`,
    });
}

/*
 * The grid cell key of a placement's centre, offset by whole cells.
 */
function bucketKey(
  placement: IAutoMoviePatternPlacement,
  cellSize: number,
  du: number,
  dv: number,
): string {
  return `${Math.floor(placement.center.u / cellSize) + du},${Math.floor(placement.center.v / cellSize) + dv}`;
}

/*
 * Smallest in-plane angle between two 180-periodic grain directions.
 */
function grainDeviation(left: number, right: number): number {
  const delta: number = AutoMovieEngineMath.positiveModulo(left - right, 180);
  return Math.min(delta, 180 - delta);
}

/*
 * The gap between two convex pieces, measured along their own edge normals.
 *
 * A joint is read perpendicular to the edges it separates, which is exactly the
 * separating-axis measurement: the largest projection gap over both pieces'
 * edge normals. A negative result is a real overlap, because no axis separated
 * them.
 */
function separation(
  left: readonly IAutoMoviePatternPoint[],
  right: readonly IAutoMoviePatternPoint[],
): number {
  let best: number = Number.NEGATIVE_INFINITY;
  for (const polygon of [left, right])
    for (let index: number = 0; index < polygon.length; ++index) {
      const from: IAutoMoviePatternPoint = polygon[index]!;
      const to: IAutoMoviePatternPoint = polygon[(index + 1) % polygon.length]!;
      const axis: IAutoMoviePatternPoint = {
        u: -(to.v - from.v),
        v: to.u - from.u,
      };
      const length: number = Math.sqrt(axis.u * axis.u + axis.v * axis.v);
      const normal: IAutoMoviePatternPoint = {
        u: axis.u / length,
        v: axis.v / length,
      };
      const a: IProjectionInterval = project(left, normal);
      const b: IProjectionInterval = project(right, normal);
      best = Math.max(best, Math.max(b.min - a.max, a.min - b.max));
    }
  return best;
}

/*
 * The interval a polygon's corners cover along one unit axis.
 */
function project(
  polygon: readonly IAutoMoviePatternPoint[],
  axis: IAutoMoviePatternPoint,
): IProjectionInterval {
  let min: number = Number.POSITIVE_INFINITY;
  let max: number = Number.NEGATIVE_INFINITY;
  for (const point of polygon) {
    const value: number = point.u * axis.u + point.v * axis.v;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return { min, max };
}

/*
 * One panel's approximate orthonormal world basis and developed anchor.
 */
interface IResolvedPanel {
  /*
   * Face-local metre point origin sits at.
   */
  anchor: IAutoMoviePatternPoint;

  /*
   * World point the panel is measured from.
   */
  origin: IAutoMovieVector3;

  /*
   * Unit world direction of the panel's U axis.
   */
  u: IAutoMovieVector3;

  /*
   * Unit world direction of the panel's V axis.
   */
  v: IAutoMovieVector3;

  /*
   * Computed world face normal, `u × v`, under the approximate frame checks.
   */
  normal: IAutoMovieVector3;
}

/*
 * Index each declared quantity zone's facet, including zones with no survivors.
 */
function resolveFacets(
  result: IAutoMovieSurfacePatternResult,
  facets: readonly IAutoMoviePatternFacet[],
): Map<string, IResolvedPanel> {
  const zones: Set<string> = new Set(
    result.quantities.zones.map(
      (one: IAutoMoviePatternZoneQuantities): string => one.zone,
    ),
  );
  const panels: Map<string, IResolvedPanel> = new Map();
  for (const facet of facets) {
    if (!zones.has(facet.zone))
      throw new Error(
        `pattern facet names zone "${facet.zone}", which pattern "${result.id}" did not lay`,
      );
    if (panels.has(facet.zone))
      throw new Error(`pattern facet zone "${facet.zone}" must be unique`);
    panels.set(
      facet.zone,
      resolvePanel(
        facet.anchor,
        facet.frame,
        `pattern facet "${facet.zone}" frame`,
      ),
    );
  }
  return panels;
}

/*
 * Validate one frame and anchor against the approximate orthonormality
 * tolerance.
 */
function resolvePanel(
  anchor: IAutoMoviePatternPoint,
  frame: IAutoMoviePatternFaceFrame,
  label: string,
): IResolvedPanel {
  const u: IAutoMovieVector3 = unitAxis(frame.u, `${label} u`);
  const v: IAutoMovieVector3 = unitAxis(frame.v, `${label} v`);
  if (Math.abs(AutoMovieEngineVector3.dot(u, v)) > 1e-6)
    throw new Error(`${label} axes must be perpendicular`);
  return {
    anchor,
    origin: frame.origin,
    u,
    v,
    normal: AutoMovieEngineVector3.cross(u, v),
  };
}

/*
 * Refuse an axis that is not unit length within `1e-6`.
 */
function unitAxis(axis: IAutoMovieVector3, label: string): IAutoMovieVector3 {
  if (Math.abs(AutoMovieEngineVector3.length(axis) - 1) > 1e-6)
    throw new Error(`${label} must be a unit vector`);
  return axis;
}

/*
 * A two-component UV quantity: a matrix row or sheet point, in turns.
 */
interface IUvRow {
  /*
   * First component.
   */
  x: number;

  /*
   * Second component.
   */
  y: number;
}

/*
 * Where a face point falls on a sheet turned by the grain, in turns.
 */
function sheetPoint(
  point: IAutoMoviePatternPoint,
  origin: IAutoMoviePatternPoint,
  grain: number,
  tile: ISheetPointTile,
): IUvRow {
  const cosine: number = Math.cos(grain);
  const sine: number = Math.sin(grain);
  const alongU: number = point.u - origin.u;
  const alongV: number = point.v - origin.v;
  return {
    x: (cosine * alongU + sine * alongV) / tile.u,
    y: (-sine * alongU + cosine * alongV) / tile.v,
  };
}

interface ISheetPointTile {
  u: number;
  v: number;
}

/*
 * Report every finish contradiction between a stack and the faces it presents.
 *
 * A finish is only a finish where it can be seen. Index zero presents the first
 * face and the final index the last one, so a finish anywhere else is either a
 * second coat over the finish beside it or a layer buried where nothing reaches
 * it; both are defects, and naming them apart is what tells the author whether
 * to delete a layer or move it.
 */
function appendFinishDefects(
  assembly: IAutoMovieMaterialAssembly,
  collector: IAutoMovieViolationCollector,
  root: string,
): void {
  const layers: readonly IAutoMovieMaterialLayer[] = assembly.layers;
  if (layers.length === 0) return;
  const last: number = layers.length - 1;
  layers.forEach((layer: IAutoMovieMaterialLayer, index: number): void => {
    if (!layer.finish || index === 0 || index === last) return;
    const doubled: boolean =
      layers[index - 1]!.finish || layers[index + 1]!.finish;
    collector.push(
      "type",
      `${root}.layers[${index}].finish`,
      doubled
        ? `material layer "${layer.id}" lays a finish over the finish beside it`
        : `material layer "${layer.id}" is a finish buried between layers and reaches no exposed face`,
      layer.finish,
    );
  });
  // One entry per presenting layer: a single-layer stack presents both faces
  // with layer 0, so its finish answers for both at once.
  const terminals: Map<number, ("first" | "last")[]> = new Map();
  terminals.set(0, ["first"]);
  terminals.set(last, [...(terminals.get(last) ?? []), "last"]);
  for (const [index, faces] of terminals) {
    const layer: IAutoMovieMaterialLayer = layers[index]!;
    const exposed: ("first" | "last")[] = faces.filter(
      (face: "first" | "last"): boolean => assembly.faces[face] === "exposed",
    );
    if (exposed.length > 0 && !layer.finish)
      collector.push(
        "type",
        `${root}.layers[${index}].finish`,
        `no finish presents the exposed ${exposed.join(" and ")} face; material layer "${layer.id}" is the layer that reaches it`,
        layer.finish,
      );
    if (exposed.length === 0 && layer.finish)
      collector.push(
        "type",
        `${root}.layers[${index}].finish`,
        `material layer "${layer.id}" spends a finish on the concealed ${faces.join(" and ")} face`,
        layer.finish,
      );
  }
}

/*
 * Refuse a wrapping layer that sits behind a layer stopping at the jamb.
 *
 * Lining an opening is a run that starts at a face: a layer cannot turn the
 * corner into the reveal if the layer in front of it already ended there. A
 * buried wrap would otherwise be counted into the finished opening size and
 * quietly narrow a door nothing actually lines.
 */
function appendWrapDefects(
  layers: readonly IAutoMovieMaterialLayer[],
  collector: IAutoMovieViolationCollector,
  root: string,
): void {
  // The wrapping runs that start at the first and at the last face; the tail
  // never reaches into the lead, so an all-wrapping stack is counted once.
  let lead: number = 0;
  while (lead < layers.length && layers[lead]!.wrapsOpening) lead += 1;
  let tail: number = 0;
  while (
    tail < layers.length - lead &&
    layers[layers.length - 1 - tail]!.wrapsOpening
  )
    tail += 1;
  layers.forEach((layer: IAutoMovieMaterialLayer, index: number): void => {
    if (!layer.wrapsOpening) return;
    if (index < lead || index >= layers.length - tail) return;
    collector.push(
      "type",
      `${root}.layers[${index}].wrapsOpening`,
      `material layer "${layer.id}" wraps an opening from behind a layer that stops at the jamb`,
      layer.wrapsOpening,
    );
  });
}

/*
 * A present value must be strictly above `limit`.
 */
function above(
  value: number | null,
  limit: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (value !== null && value <= limit)
    collector.push(
      "range",
      path,
      `${label} must be > ${limit}, but was ${value}`,
      value,
    );
}

/*
 * A present value must be at least `limit`.
 */
function atLeast(
  value: number | null,
  limit: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (value !== null && value < limit)
    collector.push(
      "range",
      path,
      `${label} must be >= ${limit}, but was ${value}`,
      value,
    );
}

/*
 * Each record's parent by id; a repeated id keeps its first record.
 */
function parentsOf(
  records: readonly IParentsOfRecord[],
): Map<string, string | null> {
  const parents: Map<string, string | null> = new Map();
  for (const record of records)
    if (!parents.has(record.id)) parents.set(record.id, record.parent);
  return parents;
}

/*
 * A unit root must be declared and must have no parent.
 */
function checkRoot(
  parents: ReadonlyMap<string, string | null>,
  id: string,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (!parents.has(id))
    collector.push("type", path, `${label} "${id}" does not resolve`, id);
  else if (parents.get(id) !== null)
    collector.push("type", path, `${label} "${id}" must have no parent`, id);
}

/*
 * Report every record whose topmost ancestor is no unit's root.
 */
function appendOwnership(
  records: readonly IAppendOwnershipRecord[],
  parents: ReadonlyMap<string, string | null>,
  roots: ReadonlySet<string>,
  path: string,
  label: string,
  rootLabel: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  records.forEach(
    (record: { id: string; parent: string | null }, index: number): void => {
      const seen: Set<string> = new Set([record.id]);
      let current: string = record.id;
      let parent: string | null = record.parent;
      while (parent !== null) {
        // A dangling or cyclic parent is already reported on its own path, and
        // walking it further would only repeat that one defect as an ownership
        // gap the author cannot act on.
        if (!parents.has(parent) || seen.has(parent)) return;
        seen.add(parent);
        current = parent;
        parent = parents.get(parent)!;
      }
      if (!roots.has(current))
        collector.push(
          "type",
          `${path}[${index}].parent`,
          `${label} "${record.id}" belongs to no building unit; its topmost ${label} "${current}" must be declared as some building unit's ${rootLabel}`,
          record.parent,
        );
    },
  );
}

interface IParentsOfRecord {
  id: string;
  parent: string | null;
}

interface IAppendOwnershipRecord {
  id: string;
  parent: string | null;
}

interface IValidateBuiltCarriageServiceClaim {
  space: string;
  carriage: string;
  at: number;
}

/*
 * A varying section: 2+ stations from 0 to 1, increasing, each positive.
 */
function validateSections(
  sections: readonly IAutoMovieConnectorSection[],
  path: string,
  collector: IAutoMovieViolationAppendSink.IPositive,
): void {
  if (sections.length < 2) {
    collector.push(
      "range",
      path,
      `a varying connector section needs at least 2 stations, but had ${sections.length}`,
      sections.length,
    );
    return;
  }
  if (sections[0]!.at !== 0)
    collector.push(
      "range",
      `${path}[0].at`,
      `a varying connector section must begin at 0, but began at ${sections[0]!.at}`,
      sections[0]!.at,
    );
  const last: number = sections.length - 1;
  if (sections[last]!.at !== 1)
    collector.push(
      "range",
      `${path}[${last}].at`,
      `a varying connector section must end at 1, but ended at ${sections[last]!.at}`,
      sections[last]!.at,
    );
  sections.forEach(
    (section: IAutoMovieConnectorSection, index: number): void => {
      if (index > 0 && section.at <= sections[index - 1]!.at)
        collector.push(
          "range",
          `${path}[${index}].at`,
          `connector section stations must strictly increase, but ${section.at} followed ${sections[index - 1]!.at}`,
          section.at,
        );
      collector.positive(
        `${path}[${index}].width`,
        section.width,
        "section width",
      );
      collector.positive(
        `${path}[${index}].clearHeight`,
        section.clearHeight,
        "section clear height",
      );
    },
  );
}

/*
 * Append a nested validation's findings, warnings included, re-rooting each
 * `$input` path onto this record.
 */
function appendNested(
  collector: IAutoMovieViolationCollector,
  validation: IAutoMovieValidation,
  reroot: (path: string) => string,
): void {
  const items: readonly IAutoMovieConstraintViolation[] =
    validation.success === false
      ? validation.violations
      : (validation.warnings ?? []);
  for (const item of items)
    collector.items.push({ ...item, path: reroot(item.path) });
}

interface IValidateBuiltEnvironmentBoundaries {
  ids: Set<string>;
  faces: Map<string, IAutoMovieBoundaryFace>;
}

/*
 * One opening's void: its outline and bulges, the region its arc hull encloses,
 * and that hull staying on the host face. Returns the hull when the void itself
 * is usable, or null.
 */
function validateVoid(
  opening: IAutoMovieBuiltOpening,
  path: string,
  host: IAutoMovieBuiltBoundary | undefined,
  face: IAutoMovieBoundaryFace | undefined,
  collector: IAutoMovieViolationAppendItemsSink,
): IAutoMoviePlanarPoint[] | null {
  if (opening.profile === undefined) return null;
  const profilePath: string = `${path}.profile`;
  if (host !== undefined && host.face === undefined)
    collector.push(
      "type",
      profilePath,
      `opening "${opening.id}" states a void, but its host boundary "${opening.boundary}" declares no face to cut it in`,
      opening.boundary,
    );
  const before: number = collector.items.length;
  AutoMovieEngineBuiltEnvironment.outlineIsClosed(
    opening.profile.outline,
    2,
    `${profilePath}.outline`,
    "opening outline",
    collector,
  );
  const bulges: number[] | undefined = opening.profile.bulges;
  if (bulges !== undefined) {
    if (bulges.length !== opening.profile.outline.length)
      collector.push(
        "type",
        `${profilePath}.bulges`,
        `an opening states ${bulges.length} bulges for ${opening.profile.outline.length} edges`,
        bulges.length,
      );
    bulges.forEach((bulge: number, bulgeIndex: number): void => {
      if (Math.abs(bulge) > 1)
        collector.push(
          "range",
          `${profilePath}.bulges[${bulgeIndex}]`,
          `an edge bulge must be within [-1, 1], because an arc longer than a half turn is authored as two edges, but was ${bulge}`,
          bulge,
        );
    });
  }
  // The region an arc encloses is the hull's, not the corner polygon's: two
  // corners and two half turns are a circle, which the corners alone call flat.
  if (collector.items.length !== before) return null;
  const hull: IAutoMoviePlanarPoint[] = AutoMovieEnginePlanarGeometry.outlineHull(
    opening.profile,
  );
  AutoMovieEngineBuiltEnvironmentWorkflow.appendRegionDefects(
    hull,
    `${profilePath}.outline`,
    "opening outline",
    collector,
  );
  if (collector.items.length !== before) return null;
  // A missing or malformed host face is already reported on its own path, and
  // repeating it here would only hide the one defect worth acting on.
  if (face !== undefined && AutoMovieEnginePlanarGeometry.polygonInside(hull, face.outline) === false)
    collector.push(
      "range",
      `${profilePath}.outline`,
      `opening "${opening.id}" leaves the face of its host boundary "${opening.boundary}"`,
      opening.profile.outline,
    );
  return hull;
}

function validatePrototypeBounds(
  bounds: IAutoMovieBuiltPopulation["prototypeBounds"],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  for (const axis of VALIDATE_BUILT_POPULATION_AXES)
    ordered(
      bounds.min[axis],
      bounds.max[axis],
      `${path}.${axis}`,
      `population prototype ${axis} bounds`,
      collector,
    );
}

function validateSet(
  set: IAutoMovieInstanceSetDesign,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  positiveInteger(
    set.count,
    `${path}.count`,
    "population slot count",
    collector,
  );
  validateVariation(set.variation, `${path}.variation`, collector);
  validateLayout(set, `${path}.layout`, collector);
}

function validateVariation(
  variation: IAutoMovieInstanceSetDesign["variation"],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  validateBuiltPopulationPositive(
    variation.scale.min,
    `${path}.scale.min`,
    "population minimum scale",
    collector,
  );
  validateBuiltPopulationPositive(
    variation.scale.max,
    `${path}.scale.max`,
    "population maximum scale",
    collector,
  );
  ordered(
    variation.scale.min,
    variation.scale.max,
    `${path}.scale`,
    "population scale range",
    collector,
  );
  const scale3: IAutoMovieInstanceSetDesign["variation"]["scale3"] =
    variation.scale3;
  if (scale3 !== undefined)
    for (const axis of VALIDATE_BUILT_POPULATION_AXES) {
      validateBuiltPopulationPositive(
        scale3.min[axis],
        `${path}.scale3.min.${axis}`,
        `population minimum ${axis} scale`,
        collector,
      );
      validateBuiltPopulationPositive(
        scale3.max[axis],
        `${path}.scale3.max.${axis}`,
        `population maximum ${axis} scale`,
        collector,
      );
      ordered(
        scale3.min[axis],
        scale3.max[axis],
        `${path}.scale3.${axis}`,
        `population ${axis} scale range`,
        collector,
      );
    }
  const rotation: IAutoMovieInstanceSetDesign["variation"]["rotationDeg"] =
    variation.rotationDeg;
  if (rotation !== undefined)
    for (const axis of VALIDATE_BUILT_POPULATION_AXES) {
      const range: IValidateVariationRange = rotation[axis];
      ordered(
        range.min,
        range.max,
        `${path}.rotationDeg.${axis}`,
        `population ${axis} rotation range`,
        collector,
      );
    }
}

function validateLayout(
  set: IAutoMovieInstanceSetDesign,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const layout: IAutoMovieInstanceSetDesign["layout"] = set.layout;
  if (layout.kind === "along-route") {
    collector.push(
      "type",
      `${path}.kind`,
      'a building population may not use the "along-route" layout: a route is a production-world fact this record carries no field for, so such a population belongs to the world rather than to a building space',
      layout.kind,
    );
    return;
  }
  if (layout.kind === "scatter") {
    validateBuiltPopulationPositive(
      layout.radius,
      `${path}.radius`,
      "population scatter radius",
      collector,
    );
    if (layout.ground !== undefined)
      collector.push(
        "type",
        `${path}.ground`,
        "a terrain-grounded scatter belongs to the production world; a building scatter uses its level anchor",
        layout.ground.kind,
      );
    return;
  }
  if (layout.kind === "explicit") {
    if (layout.transforms.length < set.count)
      collector.push(
        "range",
        `${path}.transforms`,
        `an explicit population needs one transform per slot, but ${layout.transforms.length} were stated for ${set.count} slots`,
        layout.transforms.length,
      );
    layout.transforms.forEach(
      (transform: IAutoMovieExplicitInstanceTransform, index: number): void => {
        const at: string = `${path}.transforms[${index}]`;
        unitQuaternion(
          transform.rotation,
          `${at}.rotation`,
          "population slot rotation",
          collector,
        );
        for (const axis of VALIDATE_BUILT_POPULATION_AXES)
          validateBuiltPopulationPositive(
            transform.scale[axis],
            `${at}.scale.${axis}`,
            `population slot ${axis} scale`,
            collector,
          );
      },
    );
    return;
  }
  positiveInteger(
    layout.rows,
    `${path}.rows`,
    "population layout rows",
    collector,
  );
  positiveInteger(
    layout.columns,
    `${path}.columns`,
    "population layout columns",
    collector,
  );
  validateBuiltPopulationPositive(
    layout.spacing.x,
    `${path}.spacing.x`,
    "population layout x spacing",
    collector,
  );
  validateBuiltPopulationPositive(
    layout.spacing.z,
    `${path}.spacing.z`,
    "population layout z spacing",
    collector,
  );
  if (layout.kind === "lattice") {
    positiveInteger(
      layout.layers,
      `${path}.layers`,
      "population layout layers",
      collector,
    );
    validateBuiltPopulationPositive(
      layout.spacing.y,
      `${path}.spacing.y`,
      "population layout y spacing",
      collector,
    );
  }
  const capacity: number =
    layout.kind === "lattice"
      ? layout.rows * layout.columns * layout.layers
      : layout.rows * layout.columns;
  if (capacity < set.count)
    collector.push(
      "range",
      path,
      `a ${layout.kind} population's own lattice holds ${capacity} slots, which cannot carry its ${set.count}`,
      capacity,
    );
}

function positiveInteger(
  value: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (value <= 0)
    collector.push(
      "range",
      path,
      `${label} must be an integer > 0, but was ${value}`,
      value,
    );
}

/*
 * Report a range whose minimum lies above its maximum.
 */
function ordered(
  min: number,
  max: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (min > max)
    collector.push(
      "range",
      path,
      `${label} must be ordered, but ${min} is above ${max}`,
      { min, max },
    );
}

/*
 * A missing value is reported like a non-positive one, for unvalidated JSON.
 */
function validateBuiltPopulationPositive(
  value: number | undefined,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (value === undefined || value <= 0)
    collector.push(
      "range",
      path,
      `${label} must be > 0, but was ${value}`,
      value ?? null,
    );
}

function unitQuaternion(
  value: IAutoMovieQuaternion,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const norm: number = Math.hypot(value.x, value.y, value.z, value.w);
  if (Math.abs(norm - 1) > UNIT_QUATERNION_EPSILON)
    collector.push(
      "range",
      path,
      `${label} must be a unit quaternion, but its norm was ${norm}`,
      value,
    );
}

interface IValidateVariationRange {
  min: number;
  max: number;
}

/*
 * Operations affecting an element share exactly one combination search.
 */
function appendCombinedStateDefects(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const operations: IAppendCombinedStateDefectsOperation[] = [];
  environment.openings.forEach(
    (member: IAutoMovieBuiltOpening, index: number): void => {
      if (member.operation === undefined) return;
      operations.push({
        member,
        states: member.operation.states,
        current: member.operation.state,
        path: `${root}.openings[${index}].operation.states`,
        affected: AutoMovieEngineBuiltEnvironment.elementSubtree(
          environment.elements,
          member.operation.panels.map(
            (panel: IAutoMovieMovablePanel): string => panel.element,
          ),
        ),
      });
    },
  );
  environment.connectors.forEach(
    (member: IAutoMovieBuiltConnector, index: number): void => {
      if (member.operation === undefined) return;
      operations.push({
        member,
        states: member.operation.states,
        current: member.operation.state,
        path: `${root}.connectors[${index}].operation.states`,
        affected: AutoMovieEngineBuiltEnvironment.elementSubtree(
          environment.elements,
          member.operation.carriages.map(
            (carriage: IAutoMovieConnectorCarriage): string => carriage.element,
          ),
        ),
      });
    },
  );
  const groups: Map<string, IAppendCombinedStateDefectsGroupsEntry> = new Map();
  for (const element of environment.elements) {
    const indexes: number[] = [];
    operations.forEach(
      (operation: (typeof operations)[number], index: number): void => {
        if (operation.affected.includes(element.id)) indexes.push(index);
      },
    );
    if (indexes.length < 2) continue;
    const key: string = JSON.stringify(indexes);
    const group: IAppendCombinedStateDefectsGroup | undefined = groups.get(key);
    if (group === undefined)
      groups.set(key, { indexes, elements: [element.id] });
    else group.elements.push(element.id);
  }
  for (const group of groups.values()) {
    const selected: Map<
      IAutoMovieBuiltOpening | IAutoMovieBuiltConnector,
      string
    > = new Map();
    function visit(depth: number, changed: number): void {
      if (depth < group.indexes.length) {
        const operation: (typeof operations)[number] =
          operations[group.indexes[depth]!]!;
        for (const state of operation.states) {
          selected.set(operation.member, state.id);
          visit(depth + 1, changed + Number(state.id !== operation.current));
        }
        selected.delete(operation.member);
        return;
      }
      if (changed < 2) return;
      const matrices: number[][] = AutoMovieEngineBuiltEnvironment.environmentWorldMatrices(
        environment,
        (member: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector): string =>
          selected.get(member) ?? member.operation!.state,
      );
      for (const element of group.elements)
        if (
          cannotRepresentWorldTrs(
            matrices[
              environment.elements.findIndex(
                (candidate: IAutoMovieBuiltElement): boolean =>
                  candidate.id === element,
              )
            ]!,
          )
        ) {
          const assignment: IAppendCombinedStateDefectsAssignmentItem[] =
            group.indexes.map(
              (index: number): { member: string; state: string } => ({
                member: operations[index]!.member.id,
                state: selected.get(operations[index]!.member)!,
              }),
            );
          collector.push(
            "type",
            operations[group.indexes[group.indexes.length - 1]!]!.path,
            `combined operating states ${JSON.stringify(assignment)} compose shear into element "${element}", ${SHEAR_ADVICE}`,
            assignment,
          );
          break;
        }
    }
    visit(0, 0);
  }
}

/*
 * Whether a world matrix carries more than a position, rotation, and scale.
 */
function cannotRepresentWorldTrs(world: number[]): boolean {
  // Composing finite local scales can overflow binary64.
  if (world.some(AutoMovieEngineMath.overflowsBinary64)) return true;
  const decomposed: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieEngineMatrix4.decompose(world);
  const recomposed: number[] = AutoMovieEngineMatrix4.compose(
    decomposed.position,
    AutoMovieEngineQuaternion.normalize(decomposed.rotation),
    decomposed.scale,
  );
  let magnitude: number = 1;
  let difference: number = 0;
  for (let column: number = 0; column < 3; ++column)
    for (let row: number = 0; row < 3; ++row) {
      const index: number = column * 4 + row;
      if (AutoMovieEngineMath.overflowsBinary64(recomposed[index]!))
        return true;
      magnitude = Math.max(magnitude, Math.abs(world[index]!));
      difference = Math.max(
        difference,
        Math.abs(world[index]! - recomposed[index]!),
      );
    }
  return difference > magnitude * MATRIX_ROUND_TRIP_EPSILON;
}

interface IAppendCombinedStateDefectsOperationState {
  id: string;
}

interface IAppendCombinedStateDefectsGroupsEntry {
  indexes: number[];
  elements: string[];
}

interface IAppendCombinedStateDefectsGroup {
  indexes: number[];
  elements: string[];
}

interface IAppendCombinedStateDefectsAssignmentItem {
  member: string;
  state: string;
}

interface IAppendCombinedStateDefectsOperation {
  member: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector;
  states: readonly IAppendCombinedStateDefectsOperationState[];
  current: string;
  path: string;
  affected: string[];
}

/*
 * Every phase that must complete strictly before the given one, by a
 * breadth-first walk of `requires`. A prerequisite naming no phase is kept but
 * not walked: it is reported on its own path, and walking it further would only
 * repeat that one defect as an ordering complaint. A cycle terminates because
 * each phase is entered once.
 */
function phasesBefore(
  phasesById: ReadonlyMap<string, IAutoMovieDesignPhase>,
  phase: string,
): Set<string> {
  const before: Set<string> = new Set();
  const queue: string[] = [...(phasesById.get(phase)?.requires ?? [])];
  for (let index: number = 0; index < queue.length; ++index) {
    const current: string = queue[index]!;
    if (before.has(current)) continue;
    before.add(current);
    const next: IAutoMovieDesignPhase | undefined = phasesById.get(current);
    if (next !== undefined) queue.push(...next.requires);
  }
  return before;
}

/*
 * Report every imported input read without citing its current bytes once.
 */
function appendCitationDefects(
  artifact: IAutoMovieDerivedArtifact,
  subjectBytes: ReadonlyMap<string, string>,
  path: string,
  out: IAutoMovieViolationAppendSink,
): void {
  const importedInputs: Set<string> = new Set(
    artifact.inputs.filter((input: string): boolean => subjectBytes.has(input)),
  );
  const cited: Set<string> = new Set();
  artifact.assets.forEach(
    (citation: IAutoMovieDesignAssetCitation, citationIndex: number): void => {
      const citationPath: string = `${path}.assets[${citationIndex}]`;
      const current: string | undefined = subjectBytes.get(citation.subject);
      if (!importedInputs.has(citation.subject))
        out.push(
          "type",
          `${citationPath}.subject`,
          `derived artifact "${artifact.id}" cites bytes for "${citation.subject}", which is not one of its inputs carrying imported bytes`,
          citation.subject,
        );
      else if (cited.has(citation.subject))
        out.push(
          "type",
          `${citationPath}.subject`,
          `derived artifact "${artifact.id}" cites the bytes of "${citation.subject}" twice`,
          citation.subject,
        );
      else if (citation.digest !== current)
        out.push(
          "type",
          `${citationPath}.digest`,
          `derived artifact "${artifact.id}" is stale against imported input "${citation.subject}": it was computed from ${citation.digest} while that identity now carries ${String(current)}`,
          citation.digest,
        );
      cited.add(citation.subject);
    },
  );
  // In input order, like every other per-artifact complaint; the set was filled
  // from `artifact.inputs`, so iterating it keeps that order.
  for (const input of importedInputs)
    if (!cited.has(input))
      out.push(
        "type",
        `${path}.assets`,
        `derived artifact "${artifact.id}" reads imported input "${input}" without citing the bytes it read`,
        artifact.assets,
      );
}

/*
 * Whether two stamps name the same revision, variant, phase and configuration.
 */
function sameStamp(
  a: IAutoMovieDesignStamp,
  b: IAutoMovieDesignStamp,
): boolean {
  return (
    a.revision === b.revision &&
    a.variant === b.variant &&
    a.phase === b.phase &&
    a.configuration === b.configuration
  );
}

interface IValidateDesignLineageDerivedSeenEntry {
  configuration: string;
  phase: string | null;
}

interface IValidateDesignLineageDerivedPrevious {
  configuration: string;
  phase: string | null;
}

/*
 * One primitive: its frame, and its points inside that frame's extent, and
 * non-blank literal text where its type carries text. The tagged type already
 * fixes each family's point count and whether it carries text.
 */
function validatePrimitive(
  primitive: IAutoMovieObservedPrimitive,
  owner: IAutoMovieDesignSourceFrame | undefined,
  path: string,
  out: IAutoMovieViolationCollector,
): void {
  if (owner === undefined)
    out.push(
      "type",
      `${path}.frame`,
      `observed primitive frame "${primitive.frame}" does not resolve`,
      primitive.frame,
    );
  else
    primitive.points.forEach(
      (point: IAutoMovieDesignPoint, pointIndex: number): void => {
        for (const axis of ["x", "y"] as const) {
          // A mark outside the sheet it was read from was not on the sheet.
          // The check is here rather than in the frame because the frame
          // states its own extent honestly; it is the reading that has to stay
          // inside it.
          const coordinate: number = point[axis];
          const limit: number =
            axis === "x" ? owner.bounds.width : owner.bounds.height;
          if (coordinate < 0 || coordinate > limit)
            out.push(
              "range",
              `${path}.points[${pointIndex}].${axis}`,
              `observed point ${axis} must lie inside the ${owner.bounds.width}x${owner.bounds.height} extent of frame "${owner.id}", but was ${coordinate}`,
              coordinate,
            );
        }
      },
    );
  const type: IAutoMovieObservedPrimitive.Type = primitive.type;
  if (primitive.text !== null && primitive.text.trim() === "")
    out.push(
      "type",
      `${path}.text`,
      `a "${type}" primitive must carry the literal text it read`,
      primitive.text,
    );
}

/*
 * One issue: a detail, and subjects that resolve once each.
 */
function validateIssue(
  issue: IAutoMovieDesignIssue,
  primitiveIds: ReadonlySet<string>,
  candidateIds: ReadonlySet<string>,
  path: string,
  out: IAutoMovieViolationCollector,
): void {
  out.nonEmpty(`${path}.detail`, issue.detail, "design issue detail");
  if (issue.subjects.length === 0)
    out.push(
      "range",
      `${path}.subjects`,
      "a design issue must name at least one primitive or candidate",
      issue.subjects,
    );
  const subjectsSeen: Set<string> = new Set();
  issue.subjects.forEach((subject: string, subjectIndex: number): void => {
    const subjectPath: string = `${path}.subjects[${subjectIndex}]`;
    if (!primitiveIds.has(subject) && !candidateIds.has(subject))
      out.push(
        "type",
        subjectPath,
        `design issue subject "${subject}" resolves to no primitive or candidate`,
        subject,
      );
    if (subjectsSeen.has(subject))
      out.push(
        "type",
        subjectPath,
        `design issue subject "${subject}" is duplicated`,
        subject,
      );
    subjectsSeen.add(subject);
  });
}

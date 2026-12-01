import {
  AutoMovieHumanoidBone,
  AutoMovieTextureBinding,
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieCapsuleProxy,
  IAutoMovieClip,
  IAutoMovieDiagnostic,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMaterialOverlay,
  IAutoMovieSkeleton,
  IAutoMovieValidation,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieVector3,
  IAutoMovieInteractionEvent,
  IAutoMovieBone,
  IAutoMovieShotParticipant,
  IAutoMovieCompiledFormation,
  IAutoMovieSpace,
  IAutoMovieFormationSlotMotion,
  IAutoMovieCompiledFormationHero,
  IAutoMovieBeatEndState,
  IAutoMovieMotion,
  IAutoMovieKeyframe,
  IAutoMovieScriptNode,
  IAutoMovieBeat,
  IAutoMovieSurface,
  IAutoMovieAssetProvenance,
  IAutoMovieAssetUse,
} from "@automovie/interface";
import type {
  IAutoMovieSceneCollision,
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceTravelRange,
  IAutoMovieBodyCollisionResult,
  IAutoMovieCameraInspection,
  IAutoMovieClipChannelGate,
  IAutoMovieClipShapeFault,
  IAutoMovieClipTrackShapeFaults,
  IAutoMovieColor,
  IAutoMovieConstraintViolation,
  IAutoMovieDetectBodyCollision,
  IAutoMovieDetectFreeFall,
  IAutoMovieDetectSupportToppling,
  IAutoMovieExpression,
  IAutoMovieFreeFallResult,
  IAutoMovieHeightRule,
  IAutoMovieMaterialTextureSlotsMaterialTextureSlot,
  IAutoMovieMesh,
  IAutoMovieMeshTopologyValidationProps,
  IAutoMoviePlacedContact,
  IAutoMoviePlacedContinuity,
  IAutoMoviePose,
  IAutoMovieScene,
  IAutoMovieShot,
  IAutoMovieShotContract,
  IAutoMovieSupportResult,
  IAutoMovieTextureClosureInput,
  IAutoMovieTextureImageFacts,
  IAutoMovieValidateBalanceSupport,
  IAutoMovieValidateContinuity,
  IAutoMovieValidateFilmContinuity,
  IAutoMovieValidateFootSkate,
  IAutoMovieValidateFormationSlotMotions,
  IAutoMovieValidateGroundContact,
  IAutoMovieValidateModel,
  IAutoMovieValidateMotion,
  IAutoMovieValidateProfileCapabilities,
  IAutoMovieValidateSceneEnvironment,
  IAutoMovieValidateScriptTree,
  IAutoMovieValidateSelfIntersection,
  IAutoMovieValidateSpace,
  IAutoMovieValidateTextureScale,
  IAutoMovieValidateTransformScalars,
  IAutoMovieValidateUniqueBy,
  IAutoMovieViolationAppendRangeItemsSink,
  IAutoMovieViolationAppendRangeSink,
  IAutoMovieViolationAppendRotationSink,
  IAutoMovieViolationAppendSink,
  IAutoMovieSweptCapsuleCollision,
  IAutoMovieViolationCollector,
  IAutoMovieSkeletonTopology,
  IAutoMovieClosestSegmentPoints,
  IAutoMovieCollisionResponse,
  IAutoMovieResolvedBone,
  IAutoMovieHullEdge,
  IAutoMovieContactReceipt,
  IAutoMovieTrack,
  IAutoMovieContinuityTolerances,
  IAutoMovieResolveBeatProps,
  IAutoMovieFootContactWindow,
  IAutoMovieSceneEnvironment,
  IAutoMovieResolveShadowProfile,
  IAutoMovieCapsuleProxyPair,
  IAutoMovieCamera,
  IAutoMovieShotPerformance,
  IAutoMovieFontSource,
  IAutoMovieShotCoverage,
  IAutoMovieCameraClearanceReport,
  IAutoMovieSceneEnvironmentUse,
  IAutoMovieSurfaceGraphicImageUse,
} from "@automovie/interface";

import { appendMeshTopology } from "./internal/appendMeshTopology";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";
import { AutoMovieEngineRenderTexture } from "../render/AutoMovieEngineRenderTexture";
import { pushViolation } from "./internal/pushViolation";
import { indexSkeletonTopology } from "../kinematics/internal/indexSkeletonTopology";
import { closestPointsBetweenSegments } from "../math/internal/closestPointsBetweenSegments";
import { closestSegmentDistanceSquared } from "../math/internal/closestSegmentDistanceSquared";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { roundToThousandths } from "../math/internal/roundToThousandths";
import { resolvePose } from "../kinematics/internal/resolvePose";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { pointHullDistance } from "../math/internal/pointHullDistance";
import { convexHull2D } from "../math/internal/convexHull2D";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { nearestHullEdge } from "../math/internal/nearestHullEdge";
import { closestPointOnSegmentXZ } from "../math/internal/closestPointOnSegmentXZ";

import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineBeat } from "../film/AutoMovieEngineBeat";
import { validateJointAxesBasis } from "../kinematics/internal/validateJointAxesBasis";
import { validateTextureReference } from "./internal/validateTextureReference";
import { engineDiagnostic } from "./internal/engineDiagnostic";
import { interpolateAffordanceTravel } from "./internal/interpolateAffordanceTravel";
import { admitMotionSampleRate } from "./internal/admitMotionSampleRate";
import { AutoMovieEngineKinematics } from "../kinematics";
import { linearColorToSrgbHex } from "../math/internal/linearColorToSrgbHex";
import { readContinuityTolerances } from "./internal/readContinuityTolerances";
import { compareContinuityBoundary } from "./internal/compareContinuityBoundary";
import { validateExpression } from "./internal/validateExpression";
import { validatePose } from "./internal/validatePose";
import { AutoMovieEngineRenderShadow } from "../render/AutoMovieEngineRenderShadow";
import { validateUniqueIds } from "./internal/validateUniqueIds";
import { appendLightMotionsArtifact } from "./internal/appendLightMotionsArtifact";
import { appendPolygonBodyCuesArtifact } from "./internal/appendPolygonBodyCuesArtifact";
import { appendPracticalSurfacesArtifact } from "./internal/appendPracticalSurfacesArtifact";
import { appendFlamesArtifact } from "./internal/appendFlamesArtifact";
import { AutoMovieEngineTypography } from "../typography/AutoMovieEngineTypography";
import { appendSurfaceGraphicsArtifact } from "./internal/appendSurfaceGraphicsArtifact";
import { appendShotMetadataArtifact } from "./internal/appendShotMetadataArtifact";
import { toValidation } from "./internal/toValidation";
import { AutoMovieEngineSpace } from "../space";
import { channelValueWidth } from "./internal/channelValueWidth";

import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEngineAir } from "../physics/AutoMovieEngineAir";
import { ALLOWED_PARENTS } from "./internal/ALLOWED_PARENTS";
import { CENTER_BONE_EXPECTED } from "./internal/CENTER_BONE_EXPECTED";
import { CENTER_BONE_REACHABLE } from "./internal/CENTER_BONE_REACHABLE";
import { DEFAULT_FALL_DURATION } from "./internal/DEFAULT_FALL_DURATION";
import { DEFAULT_FOOT_BONES } from "./internal/DEFAULT_FOOT_BONES";
import { DEFAULT_FPS } from "./internal/DEFAULT_FPS";
import { DEFAULT_GAIN } from "./internal/DEFAULT_GAIN";
import { DEFAULT_MARGIN } from "./internal/DEFAULT_MARGIN";
import { DEFAULT_MAX_HORIZONTAL_SPEED } from "./internal/DEFAULT_MAX_HORIZONTAL_SPEED";
import { DEFAULT_SAMPLE_RATE } from "./internal/DEFAULT_SAMPLE_RATE";
import { DEFAULT_VELOCITY } from "./internal/DEFAULT_VELOCITY";
import { DIMENSIONS } from "./internal/DIMENSIONS";
import { ENVIRONMENT_MEDIA } from "./internal/ENVIRONMENT_MEDIA";
import { FORMATION_SLOT_EXCEPTION_LIMIT } from "./internal/FORMATION_SLOT_EXCEPTION_LIMIT";
import { HEX_COLOR_PATTERN } from "./internal/HEX_COLOR_PATTERN";
import type { ISweepCell } from "./internal/ISweepCell";
import type { ICollisionGroup } from "./internal/ICollisionGroup";
import type { IAuthoredScriptNode } from "./internal/IAuthoredScriptNode";
import type { ICollisionComparisons } from "./internal/ICollisionComparisons";
import type { ICollisionPair } from "./internal/ICollisionPair";
import type { ICollisionRegion } from "./internal/ICollisionRegion";
import type { IPenetration } from "./internal/IPenetration";
import type { IPreparedPart } from "./internal/IPreparedPart";
import type { ISweepSample } from "./internal/ISweepSample";
import type { IBeatBoundary } from "./internal/IBeatBoundary";
import type { ITimedPosition } from "./internal/ITimedPosition";
import type { IGroundPenetration } from "./internal/IGroundPenetration";
import type { ISegment } from "./internal/ISegment";
import type { ISurfaceSpan } from "./internal/ISurfaceSpan";
import type { IWitness } from "./internal/IWitness";
import { MARGIN_EXPECTED } from "./internal/MARGIN_EXPECTED";
import { MATERIAL_MEDIA } from "./internal/MATERIAL_MEDIA";
import { MATERIAL_SEGMENTS } from "./internal/MATERIAL_SEGMENTS";
import { OWN_SLOTS } from "./internal/OWN_SLOTS";
import { REVERSIBLE } from "./internal/REVERSIBLE";
import { SUPPORT_BONES_EXPECTED } from "./internal/SUPPORT_BONES_EXPECTED";
import { SUPPORT_BONE_EXPECTED } from "./internal/SUPPORT_BONE_EXPECTED";
import { SUPPORT_BONE_REACHABLE } from "./internal/SUPPORT_BONE_REACHABLE";
import { activeAllowances } from "./internal/activeAllowances";
import { admissible } from "./internal/admissible";
import { blend } from "./internal/blend";
import { bounded } from "./internal/bounded";
import { checkAngularSpeed } from "./internal/checkAngularSpeed";
import { checkAsset } from "./internal/checkAsset";
import { checkBinding } from "./internal/checkBinding";
import { comparePairs } from "./internal/comparePairs";
import { dimension } from "./internal/dimension";
import { down } from "./internal/down";
import { empty } from "./internal/empty";
import { endpoint } from "./internal/endpoint";
import { environmentIntent } from "./internal/environmentIntent";
import { horizontalSpeed } from "./internal/horizontalSpeed";
import { intervalRange } from "./internal/intervalRange";
import { measureGrip } from "./internal/measureGrip";
import { measureStep } from "./internal/measureStep";
import { measureSupport } from "./internal/measureSupport";
import { measureWitness } from "./internal/measureWitness";
import { nonBlank } from "./internal/nonBlank";
import { pairKey } from "./internal/pairKey";
import { positive } from "./internal/positive";
import { positiveSpacing } from "./internal/positiveSpacing";
import { prepareGroups } from "./internal/prepareGroups";
import { readHdr } from "./internal/readHdr";
import { readJpeg } from "./internal/readJpeg";
import { readPng } from "./internal/readPng";
import { readWebp } from "./internal/readWebp";
import { regionsOf } from "./internal/regionsOf";
import { representableAxis } from "./internal/representableAxis";
import { resolveCapsule } from "./internal/resolveCapsule";
import { resolveMap } from "./internal/resolveMap";
import { sample } from "./internal/sample";
import { sampleWindow } from "./internal/sampleWindow";
import { squaredBoxGap } from "./internal/squaredBoxGap";
import { stagedLightKinds } from "./internal/stagedLightKinds";
import { suggestResponse } from "./internal/suggestResponse";
import { surfaceSpan } from "./internal/surfaceSpan";
import { unique } from "./internal/unique";
import { unitPositive } from "./internal/unitPositive";
import { up } from "./internal/up";
import { usableSpan } from "./internal/usableSpan";
import { validateActorCapsules } from "./internal/validateActorCapsules";
import { validateAffordanceArticulation } from "./internal/validateAffordanceArticulation";
import { validateBufferLength } from "./internal/validateBufferLength";
import { validateExtents } from "./internal/validateExtents";
import { validateHonorableChannel } from "./internal/validateHonorableChannel";
import { validateJointConstraint } from "./internal/validateJointConstraint";
import { validateKeyframeBezier } from "./internal/validateKeyframeBezier";
import { validateLookAt } from "./internal/validateLookAt";
import { validateMaterialLobes } from "./internal/validateMaterialLobes";
import { validateMaterialOverlays } from "./internal/validateMaterialOverlays";
import { validateMaterialProcedural } from "./internal/validateMaterialProcedural";
import { validateMaterialWear } from "./internal/validateMaterialWear";
import { validateMeshSkin } from "./internal/validateMeshSkin";
import { validateMeshTargets } from "./internal/validateMeshTargets";
import { validateModelImages } from "./internal/validateModelImages";
import { validateOutline } from "./internal/validateOutline";
import { validateRefinementCycles } from "./internal/validateRefinementCycles";
import { validateSkeletonGraph } from "./internal/validateSkeletonGraph";
import { validateSurface } from "./internal/validateSurface";
import { validateTupleBuffer } from "./internal/validateTupleBuffer";
import { weightedCenterOfMass } from "./internal/weightedCenterOfMass";


/** Public operations for Auto Movie Engine Validation. */
export namespace AutoMovieEngineValidation {
  /**
   * Admit tuple/cardinality buffers, dense numeric elements, vertex references,
   * skin bindings, morph targets and their drivers, and shared welded
   * topology.
   */
  export function validateMesh(
    mesh: IAutoMovieMesh,
    path: string,
    boneNames: ReadonlySet<string>,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    validateTupleBuffer(mesh.positions, 3, `${path}.positions`, collector);
    // An empty buffer is a multiple of 3, so validateTupleBuffer accepts it; a
    // mesh with no vertices is degenerate geometry (empty GLB export, empty
    // collision proxy) and belongs in the correction round, not at render time,
    // the mesh mirror of a primitive's strictly-positive extents.
    if (mesh.positions.length === 0)
      collector.push(
        "type",
        `${path}.positions`,
        "a mesh must contain at least one vertex",
        mesh.positions.length,
      );
    const vertexCount: number = mesh.positions.length / 3;

    if (mesh.normals !== null) {
      validateTupleBuffer(mesh.normals, 3, `${path}.normals`, collector);
      validateBufferLength(
        mesh.normals,
        vertexCount * 3,
        `${path}.normals`,
        "normals must contain one xyz triple per position vertex",
        collector,
      );
    }

    if (mesh.uvs !== null) {
      validateTupleBuffer(mesh.uvs, 2, `${path}.uvs`, collector);
      validateBufferLength(
        mesh.uvs,
        vertexCount * 2,
        `${path}.uvs`,
        "uvs must contain one uv pair per position vertex",
        collector,
      );
    }

    if (mesh.colors !== undefined) {
      validateTupleBuffer(mesh.colors, 3, `${path}.colors`, collector);
      validateBufferLength(
        mesh.colors,
        vertexCount * 3,
        `${path}.colors`,
        "colors must contain one linear RGB triple per position vertex",
        collector,
      );
      mesh.colors.forEach((value: number, index: number): void => {
        if (value < 0 || value > 1)
          collector.push(
            "range",
            `${path}.colors[${index}]`,
            "vertex colour components must be in [0, 1]",
            value,
          );
      });
    }

    if (mesh.reliefWeights !== undefined) {
      validateBufferLength(
        mesh.reliefWeights,
        vertexCount,
        `${path}.reliefWeights`,
        "reliefWeights must contain one factor per position vertex",
        collector,
      );
      for (let index: number = 0; index < mesh.reliefWeights.length; ++index) {
        const value: number = mesh.reliefWeights[index]!;
        if (value < 0)
          collector.push(
            "range",
            `${path}.reliefWeights[${index}]`,
            "relief weights must be nonnegative",
            value,
          );
      }
    }

    if (mesh.indices !== null) {
      validateTupleBuffer(mesh.indices, 3, `${path}.indices`, collector);
      for (let i: number = 0; i < mesh.indices.length; ++i) {
        const index: number = mesh.indices[i]!;
        const valid: boolean = index >= 0 && index < vertexCount;
        if (!valid)
          collector.push(
            "range",
            `${path}.indices[${i}]`,
            `index must be an integer vertex reference in [0, ${vertexCount - 1}], but was ${index}`,
            index,
          );
      }
    }

    if (mesh.skin !== null)
      validateMeshSkin(
        mesh.skin,
        vertexCount,
        `${path}.skin`,
        boneNames,
        collector,
      );

    if (mesh.targets !== undefined)
      validateMeshTargets(
        mesh.targets,
        vertexCount,
        `${path}.targets`,
        boneNames,
        collector,
      );

    // Tier-5 topology (#1183): 2-manifold + consistent winding over the welded
    // surface. Self-guards on the buffers this function already reports, so it
    // never reads a malformed index. Watertightness is not demanded here: an
    // open mesh (plane, decal) is a valid model geometry.
    appendMeshTopology(mesh, path, collector, false);
  }

  /**
   * Run shared welded topology checks with caller-selected closedness policy
   * and return canonical validation.
   */
  export function validateMeshTopology(
    props: IAutoMovieMeshTopologyValidationProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    appendMeshTopology(
      props.mesh,
      props.path ?? "$input",
      collector,
      props.expectClosed ?? false,
    );
    return collector.toValidation();
  }

  /**
   * Require positive mass, declared restitution in inclusive [0,1], optional
   * static and kinetic friction, optional center-of-mass coordinates and the
   * declared drag and contact ranges, a round body's gyration no more than a
   * thin shell's 2/3, all its mass at its radius. A missing restitution remains
   * unknown and does not invalidate kinematic model construction.
   */
  export function validateBody(
    body: IAutoMovieBody,
    path: string,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    if (body.mass <= 0)
      collector.push(
        "range",
        `${path}.mass`,
        `mass must be > 0, but was ${body.mass}`,
        body.mass,
      );
    if (body.friction !== undefined)
      collector.range(`${path}.friction`, body.friction, 0, 1, "friction");
    if (body.kineticFriction !== undefined) {
      collector.range(
        `${path}.kineticFriction`,
        body.kineticFriction,
        0,
        1,
        "kinetic friction",
      );
      if (body.friction === undefined)
        collector.push(
          "type",
          `${path}.friction`,
          "kineticFriction needs the static friction it may not exceed, but friction was absent",
          body.friction,
        );
      else if (body.kineticFriction > body.friction)
        collector.push(
          "range",
          `${path}.kineticFriction`,
          `kineticFriction must not exceed the static friction ${body.friction}, but was ${body.kineticFriction}`,
          body.kineticFriction,
        );
    }
    if (body.restitution !== undefined)
      collector.range(
        `${path}.restitution`,
        body.restitution,
        0,
        1,
        "restitution",
      );
    if (body.drag !== undefined)
      for (const field of ["coefficient", "area"] as const)
        if (body.drag[field] <= 0)
          collector.push(
            "range",
            `${path}.drag.${field}`,
            `drag ${field} must be > 0, but was ${body.drag[field]}`,
            body.drag[field],
          );
    if (body.contact?.embed !== undefined && body.contact.embed < 0)
      collector.push(
        "range",
        `${path}.contact.embed`,
        `contact embed must be a depth >= 0, but was ${body.contact.embed}`,
        body.contact.embed,
      );
    if (body.contact?.rolling !== undefined)
      collector.range(
        `${path}.contact.rolling`,
        body.contact.rolling,
        0,
        1,
        "rolling resistance",
      );
    if (body.contact?.fracture !== undefined && body.contact.fracture <= 0)
      collector.push(
        "range",
        `${path}.contact.fracture`,
        `contact fracture must be an energy > 0, but was ${body.contact.fracture}`,
        body.contact.fracture,
      );
    if (
      body.contact?.gyration !== undefined &&
      (body.contact.gyration <= 0 || body.contact.gyration > 2 / 3)
    )
      collector.push(
        "range",
        `${path}.contact.gyration`,
        `contact gyration must be > 0 and no more than a thin shell's 2/3, but was ${body.contact.gyration}`,
        body.contact.gyration,
      );
    if (body.contact?.passLoss !== undefined)
      collector.range(
        `${path}.contact.passLoss`,
        body.contact.passLoss,
        0,
        1,
        "pass loss",
      );
    if (body.contact?.glance !== undefined)
      collector.range(
        `${path}.contact.glance`,
        body.contact.glance,
        0,
        90,
        "glance angle",
      );
  }

  /**
   * Require distinct skeleton endpoints that are declared and FK-reachable,
   * plus positive radius.
   */
  export function validateCapsule(
    capsule: IAutoMovieCapsuleProxy,
    path: string,
    skeletonBones: ReadonlySet<AutoMovieHumanoidBone>,
    reachableBones: ReadonlySet<AutoMovieHumanoidBone>,
    collector: IAutoMovieViolationAppendSink,
  ): boolean {
    let valid: boolean = true;
    function endpoint(bone: AutoMovieHumanoidBone, at: string): void {
      if (!skeletonBones.has(bone)) {
        valid = false;
        collector.push(
          "type",
          `${path}.${at}`,
          `capsule endpoint "${bone}" must exist in the target skeleton`,
          bone,
        );
      } else if (!reachableBones.has(bone)) {
        valid = false;
        collector.push(
          "type",
          `${path}.${at}`,
          `capsule endpoint "${bone}" is declared but not reachable from a root bone via forward kinematics`,
          bone,
        );
      }
    }
    endpoint(capsule.from, "from");
    endpoint(capsule.to, "to");
    if (capsule.from === capsule.to) {
      valid = false;
      collector.push(
        "type",
        path,
        "capsule endpoints must be two distinct bones",
        { from: capsule.from, to: capsule.to },
      );
    }
    if (capsule.radius <= 0) {
      valid = false;
      collector.push(
        "range",
        `${path}.radius`,
        `capsule radius must be > 0, but was ${capsule.radius}`,
        capsule.radius,
      );
    }
    return valid;
  }

  /**
   * Append scalar findings for a translation/rotation/scale record. Every
   * component must be each scale axis strictly positive, and rotation's
   * quaternion norm within 1e-6 of one. No value is normalized.
   *
   * @param props.transform The TRS record.
   * @param props.path Prefix of every scalar finding.
   * @param props.label Subject named in the correction text.
   * @param props.collector Caller-owned append-only finding sink.
   */
  export function validateTransformScalars(
    props: IAutoMovieValidateTransformScalars.IProps,
  ): void {
    const { transform, path, label, collector }: typeof props = props;
    collector.unitQuaternion(
      `${path}.rotation`,
      transform.rotation,
      `${label} rotation`,
    );
    for (const axis of ["x", "y", "z"] as const) {
      const value: number = transform.scale[axis];
      if (value <= 0)
        collector.push(
          "range",
          `${path}.scale.${axis}`,
          `${label} scale component must be > 0, but was ${value}`,
          value,
        );
    }
  }

  /**
   * Check a scalar against independently open or closed bounds.
   *
   * Either endpoint defaults to included. Use -Infinity for an unbounded lower
   * end and Infinity for an unbounded upper end. Rejection appends one range
   * finding to the supplied collector with the original path and value.
   */
  export function validateRange(
    value: number,
    path: string,
    min: number,
    max: number,
    label: string,
    violations: IAutoMovieConstraintViolation[],
    inclusiveMin: boolean = true,
    inclusiveMax: boolean = true,
  ): void {
    const aboveMin: boolean = inclusiveMin ? value >= min : value > min;
    const belowMax: boolean =
      max === Infinity ? true : inclusiveMax ? value <= max : value < max;
    if (!aboveMin || !belowMax)
      pushViolation(
        violations,
        "range",
        path,
        max === Infinity
          ? `${label} must be ${inclusiveMin ? ">=" : ">"} ${min}, but was ${value}`
          : `${label} must be within ${inclusiveMin ? "[" : "("}${min}, ${max}${inclusiveMax ? "]" : ")"}, but was ${value}`,
        value,
      );
  }

  /** Scan ids with a seen set, reporting later occurrences at supplied paths. */
  export function validateUniqueBy(
    entries: IAutoMovieValidateUniqueBy.IEntries,
    label: string,
    violations: IAutoMovieConstraintViolation[],
  ): void {
    const seen: Set<string> = new Set<string>();
    for (const entry of entries) {
      if (seen.has(entry.id))
        pushViolation(
          violations,
          "type",
          entry.path,
          `${label} "${entry.id}" must be unique`,
          entry.id,
        );
      seen.add(entry.id);
    }
  }

  /**
   * Append duplicate faults while scanning typed value/path pairs with one
   * local set.
   */
  export function validateUniqueValues(
    entries: ReadonlyArray<readonly [string, string]>,
    label: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const seen: Set<string> = new Set<string>();
    for (const [value, entryPath] of entries) {
      if (seen.has(value))
        collector.push(
          "type",
          entryPath,
          `${label} "${value}" must be unique within the model`,
          value,
        );
      seen.add(value);
    }
  }

  /**
   * Measure mesh UV bounding spans, reject normalized spans over1+1e-9 and warn
   * when repeating surface-metre tile size exceeds the span.
   */
  export function validateTextureScale(
    props: IAutoMovieValidateTextureScale.IProps,
  ): IAutoMovieValidation {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    props.models.forEach((model: IAutoMovieModel, modelIndex: number): void => {
      const materials: Map<string, IAutoMovieMaterial> = new Map(
        model.materials.map(
          (material: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [
            material.id,
            material,
          ],
        ),
      );
      model.parts.forEach(
        (part: IAutoMovieModelPart, partIndex: number): void => {
          const span: ISurfaceSpan | null = surfaceSpan(part);
          if (span === null) return;
          if (part.material === null) return;
          const material: IAutoMovieMaterial | undefined = materials.get(
            part.material,
          );
          if (material === undefined) return;
          for (const { path: slot, reference } of materialTextureSlots(
            material,
          )) {
            checkBinding({
              binding: reference,
              slot: slot.slice(1),
              span,
              part,
              material,
              path: `$input.models[${modelIndex}].parts[${partIndex}]`,
              out,
            });
          }
        },
      );
    });
    return out.toValidation();
  }

  /**
   * Sample two capsule-proxy actors and return overlap advice, contact events
   * and an optional response.
   */
  export function detectBodyCollision(
    props: IAutoMovieDetectBodyCollision.IProps,
  ): IAutoMovieBodyCollisionResult {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const path: string = props.path ?? "$input";
    const sampleRate: number =
      props.sampleRate === undefined ? DEFAULT_SAMPLE_RATE : props.sampleRate;
    const gain: number =
      props.gainDegPerImpulse === undefined
        ? DEFAULT_GAIN
        : props.gainDegPerImpulse;
    const suppressed: boolean = props.physicsIntent !== undefined;

    if (sampleRate <= 0) {
      collector.push(
        "range",
        `${path}.sampleRate`,
        `sampleRate must be > 0, but was ${sampleRate}`,
        sampleRate,
      );
      return { validation: collector.toValidation(), events: [], response: null };
    }

    // Validate every capsule against its actor's rig before sampling, the same
    // precondition validateSelfIntersection enforces on itself. A malformed
    // capsule (bone not on the rig, FK-unreachable, non-distinct endpoints, bad
    // radius) resolves to an undefined world position and a NaN distance (or
    // crashes outright, #1056), and `NaN < minimum` is false, so an unguarded
    // run would drop the overlap in silence. These are structural errors, not
    // physics warnings: return before sampling.
    const topologyA: IAutoMovieSkeletonTopology = indexSkeletonTopology(
      props.a.skeleton,
    );
    const topologyB: IAutoMovieSkeletonTopology = indexSkeletonTopology(
      props.b.skeleton,
    );
    const capsulesValid: boolean = [
      validateActorCapsules(props.a, `${path}.a`, topologyA, collector),
      validateActorCapsules(props.b, `${path}.b`, topologyB, collector),
    ].every(Boolean);
    if (!capsulesValid)
      return { validation: collector.toValidation(), events: [], response: null };

    const duration: number = Math.min(
      props.a.motion.duration,
      props.b.motion.duration,
    );
    const times: number[] = AutoMovieEngineMotionSampling.sampleTimes(duration, sampleRate);
    const mapsA: Map<AutoMovieHumanoidBone, IAutoMovieVector3>[] = times.map(
      (time: number): Map<AutoMovieHumanoidBone, IAutoMovieVector3> =>
        resolveMap(props.a, time, topologyA),
    );
    const mapsB: Map<AutoMovieHumanoidBone, IAutoMovieVector3>[] = times.map(
      (time: number): Map<AutoMovieHumanoidBone, IAutoMovieVector3> =>
        resolveMap(props.b, time, topologyB),
    );

    const penetrations: IPenetration[] = [];
    times.forEach((time: number, frame: number): void => {
      props.a.capsules.forEach((ca: IAutoMovieCapsuleProxy): void => {
        props.b.capsules.forEach((cb: IAutoMovieCapsuleProxy): void => {
          const closest: IAutoMovieClosestSegmentPoints =
            closestPointsBetweenSegments(
              mapsA[frame]!.get(ca.from)!,
              mapsA[frame]!.get(ca.to)!,
              mapsB[frame]!.get(cb.from)!,
              mapsB[frame]!.get(cb.to)!,
            );
          const minimum: number = ca.radius + cb.radius;
          if (closest.distance < minimum)
            penetrations.push({
              frame,
              time,
              from: ca.from,
              otherFrom: cb.from,
              depth: minimum - closest.distance,
              pointA: closest.pointA,
              pointB: closest.pointB,
            });
        });
      });
    });

    const events: IAutoMovieInteractionEvent[] = penetrations.map(
      (
        pen: IPenetration,
        i: number,
      ): {
        id: string;
        kind: "contact";
        source: "sampledProximity";
        time: number;
        actor: string;
        target: string;
        object: null;
        point: IAutoMovieVector3;
        actionIndex: null;
        reaction: null;
      } => ({
        id: `contact:${i}`,
        kind: "contact",
        source: "sampledProximity",
        time: pen.time,
        actor: props.a.node,
        target: props.b.node,
        object: null,
        point: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(pen.pointA, pen.pointB),
          0.5,
        ),
        actionIndex: null,
        reaction: null,
      }),
    );

    if (suppressed || penetrations.length === 0)
      return { validation: collector.toValidation(), events, response: null };

    penetrations.forEach((pen: IPenetration, i: number): void => {
      collector.warn(
        "physics",
        `${path}.contacts[${i}].distance`,
        `bodies "${props.a.node}" and "${props.b.node}" overlap by ${roundToThousandths(pen.depth)}m at t=${roundToThousandths(pen.time)}s`,
        pen.depth,
        pen.depth,
      );
    });

    // Geometry is already observed. Only a requested response needs authored
    // physical quantities; report both actors' faults without inventing them.
    const beforeResponseAdmission: number = collector.items.length;
    for (const [side, actor] of [
      ["a", props.a],
      ["b", props.b],
    ] as const) {
      const body: IAutoMovieBody | null = actor.body;
      const bodyPath: string = `${path}.${side}.body`;
      if (body === null || body === undefined) {
        collector.push(
          "type",
          bodyPath,
          `actor "${actor.node}" needs an authored physical body with mass and restitution before a collision response can be suggested`,
          body,
        );
        continue;
      }
      if (body.mass <= 0)
        collector.push(
          "range",
          `${bodyPath}.mass`,
          `body "${actor.node}" needs a positive authored mass in kilograms`,
          body.mass,
        );
      if (body.restitution === undefined)
        collector.push(
          "type",
          `${bodyPath}.restitution`,
          `body "${actor.node}" needs an explicitly authored or calibrated body restitution parameter before a collision response can be suggested`,
          body.restitution,
        );
      else
        collector.range(
          `${bodyPath}.restitution`,
          body.restitution,
          0,
          1,
          "body restitution",
        );
    }
    if (collector.items.length !== beforeResponseAdmission)
      return { validation: collector.toValidation(), events, response: null };

    const response: IAutoMovieCollisionResponse = suggestResponse(
      props,
      penetrations,
      sampleRate,
      mapsA,
      mapsB,
      gain,
    );
    return { validation: collector.toValidation(), events, response };
  }

  /**
   * Advise free fall for an unsupported, unattached body that is not already
   * falling.
   */
  export function detectFreeFall(
    props: IAutoMovieDetectFreeFall.IProps,
  ): IAutoMovieFreeFallResult {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const path: string = props.path ?? "$input";
    const margin: number =
      props.margin === undefined ? DEFAULT_MARGIN : props.margin;
    const fallDuration: number =
      props.fallDuration === undefined
        ? DEFAULT_FALL_DURATION
        : props.fallDuration;
    const node: string | null = props.node ?? null;

    if (margin < 0) {
      collector.push(
        "range",
        `${path}.margin`,
        `margin must be >= 0, but was ${margin}`,
        margin,
      );
      return empty(collector);
    }
    if (fallDuration <= 0) {
      collector.push(
        "range",
        `${path}.fallDuration`,
        `fallDuration must be > 0, but was ${fallDuration}`,
        fallDuration,
      );
      return empty(collector);
    }

    const supported: boolean =
      props.support.length > 0 &&
      pointHullDistance(props.centerOfMass, convexHull2D(props.support)) <=
        margin;
    const expectedToFall: boolean =
      props.body !== null && !supported && !props.attached && !props.falling;
    if (!expectedToFall) return empty(collector);

    const event: IAutoMovieInteractionEvent = {
      id: "fall:0",
      kind: "fall",
      source: "sampledProximity",
      time: 0,
      actor: node,
      target: null,
      object: null,
      point: props.centerOfMass,
      actionIndex: null,
      reaction: null,
    };
    if (props.physicsIntent !== undefined)
      return {
        validation: collector.toValidation(),
        events: [event],
        trajectory: null,
      };

    collector.warn(
      "physics",
      `${path}.gravity`,
      `object${node === null ? "" : ` "${node}"`} is unsupported and would fall`,
      props.centerOfMass,
    );
    const trajectory: IAutoMovieClip = AutoMovieEngineAir.projectileTrajectory(
      node ?? "object",
      {
        origin: props.centerOfMass,
        velocity: props.velocity ?? DEFAULT_VELOCITY,
        gravity: props.gravity ?? AutoMovieEngineGravity.DOWN,
      },
      fallDuration,
      props.fps ?? DEFAULT_FPS,
    );
    return { validation: collector.toValidation(), events: [event], trajectory };
  }

  /** Advise a topple when an XZ center lies beyond a support hull and margin. */
  export function detectSupportToppling(
    props: IAutoMovieDetectSupportToppling.IProps,
  ): IAutoMovieSupportResult {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const path: string = props.path ?? "$input";
    const margin: number =
      props.margin === undefined ? DEFAULT_MARGIN : props.margin;
    const node: string | null = props.node ?? null;

    if (props.support.length === 0) {
      collector.push(
        "type",
        `${path}.support`,
        "support must contain at least one contact point",
        props.support,
      );
      return { validation: collector.toValidation(), events: [], toppling: null };
    }
    if (margin < 0) {
      collector.push(
        "range",
        `${path}.margin`,
        `margin must be >= 0, but was ${margin}`,
        margin,
      );
      return { validation: collector.toValidation(), events: [], toppling: null };
    }

    const hull: IAutoMovieVector3[] = convexHull2D(props.support);
    const distance: number = pointHullDistance(props.centerOfMass, hull);
    if (distance <= margin)
      return { validation: collector.toValidation(), events: [], toppling: null };

    const edge: IAutoMovieHullEdge = nearestHullEdge(props.centerOfMass, hull);
    const nearest: IAutoMovieVector3 = closestPointOnSegmentXZ(
      props.centerOfMass,
      edge.start,
      edge.end,
    );
    const fallDirection: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: props.centerOfMass.x - nearest.x,
      y: 0,
      z: props.centerOfMass.z - nearest.z,
    });
    const overshoot: number = distance - margin;
    const event: IAutoMovieInteractionEvent = {
      id: "fall:0",
      kind: "fall",
      source: "sampledProximity",
      time: 0,
      actor: node,
      target: null,
      object: null,
      point: { x: nearest.x, y: props.centerOfMass.y, z: nearest.z },
      actionIndex: null,
      reaction: null,
    };

    if (props.physicsIntent !== undefined)
      return {
        validation: collector.toValidation(),
        events: [event],
        toppling: null,
      };

    collector.warn(
      "physics",
      `${path}.support.overshoot`,
      `object${node === null ? "" : ` "${node}"`} center of mass overhangs its support by ${roundToThousandths(overshoot)}m and would topple`,
      overshoot,
      overshoot,
    );
    return {
      validation: collector.toValidation(),
      events: [event],
      toppling: {
        tipEdgeStart: edge.start,
        tipEdgeEnd: edge.end,
        fallDirection,
        overshoot,
      },
    };
  }

  /**
   * Measure a support or grip using already placed observations at one film
   * instant. Support gives signed normal gap and tangential slip in metres.
   * Grip gives position separation in metres and the shortest orientation
   * separation in radians. An absent sample leaves the check unsupported.
   * Invalid observations or limits produce findings without measurements.
   */
  export function measurePlacedContact(
    props: IAutoMoviePlacedContact.IProps,
  ): IAutoMoviePlacedContact.IResult {
    if (props.sample === undefined)
      return { success: false, type: "unsupported" };
    return props.kind === "support"
      ? measureSupport(props, props.sample)
      : measureGrip(props, props.sample);
  }

  /**
   * Check one raw placed transform, a declared continuous pair, or a custody
   * rule. The timeline owner supplies actual endpoints in film presentation
   * seconds. Equal times are allowed for a required seam. A known cut or
   * declared discontinuity excludes only the pair comparison. Unavailable
   * observations leave coverage unsupported.
   */
  export function measurePlacedContinuity(
    props: IAutoMoviePlacedContinuity.IProps,
  ): IAutoMoviePlacedContinuity.IResult {
    if (props.kind === "step") return measureStep(props);

    const { path } = props;
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    if (props.kind === "transform") {
      if (props.observation === undefined)
        return { success: false, type: "unsupported" };
      if (props.observation.kind === "present")
        validateTransformScalars({
          transform: props.observation.transform,
          path,
          label: "placed transform",
          collector,
        });
      else
        collector.push(
          "coverage",
          path,
          "required placed transform is missing",
          undefined,
        );
    } else {
      if (props.holder === undefined)
        return { success: false, type: "unsupported" };
      if (props.allowed.length === 0)
        collector.push(
          "type",
          `${path}.allowed`,
          "custody rule must allow at least one holder or a free prop",
          props.allowed,
        );
      else if (!props.allowed.includes(props.holder))
        collector.push(
          "temporal",
          `${path}.holder`,
          "holder must be allowed by the active custody rule",
          props.holder,
        );
    }
    return { success: true, violations: collector.items };
  }

  /**
   * Measure external interpenetration from the film owner's evaluated parts.
   *
   * Same-layer paths and explicit group ownership govern comparisons. The
   * widest candidate search sorts world group bounds on X and stops at a
   * separating frontier. Optional region bounds are built and compared only for
   * groups that overlap another group. The initialized convex query measures
   * surviving supported pairs without resampling the film. Tangency,
   * native-precision uncertainty and any overlap involving an enclosing or
   * proxy solid are candidates; separation of an enclosing solid proves
   * clearance.
   *
   * @param props Current world parts, local time, supplied convex query and
   *   work budget.
   * @returns Stable measured findings, comparison counts and remaining
   *   coverage.
   */
  export function measureSceneCollision(
    props: IAutoMovieSceneCollision.IProps,
  ): IAutoMovieSceneCollision.IResult {
    if (props.maxComparisons < 0)
      throw new Error("Invalid scene collision time or comparison budget");

    const allowances: Map<string, number> = activeAllowances(
      props.allowances ?? [],
      props.seconds,
    );
    const unboundedParts: string[] = [];
    const proxyParts: string[] = [];
    const internalGroups: Map<string, IAutoMovieSceneCollision.ICollisionGroup> = new Map();
    const groups: ICollisionGroup[] = prepareGroups(
      props.parts,
      props.refinement === "region",
      unboundedParts,
      proxyParts,
      internalGroups,
    );
    const findings: IAutoMovieSceneCollision.IFinding[] = [];
    const unavailablePairs: ICollisionPair[] = [];
    const compared: ICollisionComparisons = {
      groups: 0,
      regions: 0,
      parts: 0,
      shapes: 0,
    };
    let remaining: number = props.maxComparisons;
    let budgetExhausted: boolean = false;

    /*
     * Account for an actual attempted comparison, before reading its result.
     */
    function spend(kind: keyof typeof compared): boolean {
      if (remaining === 0) {
        budgetExhausted = true;
        return false;
      }
      --remaining;
      ++compared[kind];
      return true;
    }

    /*
     * Refine a surviving group or region with the common leaf predicate.
     */
    function visitParts(left: ICollisionRegion, right: ICollisionRegion): void {
      for (const a of left.parts)
        for (const b of right.parts) {
          if (!spend("parts")) return;
          if (!AutoMovieEngineGeometry.subjectBoxesOverlap(a.bounds, b.bounds)) continue;
          const [first, second]: [IPreparedPart, IPreparedPart] =
            AutoMovieEngineText.compareCodeUnits(a.source.id, b.source.id) < 0
              ? [a, b]
              : [b, a];
          const allowance: number | null =
            allowances.get(pairKey(first.source.id, second.source.id)) ?? null;
          const firstShape: IAutoMovieSceneCollision.IPart["geometry"] = first.source.geometry;
          const secondShape: IAutoMovieSceneCollision.IPart["geometry"] = second.source.geometry;
          if (firstShape?.kind !== "shape" || secondShape?.kind !== "shape") {
            findings.push({
              first: first.source.id,
              second: second.source.id,
              seconds: props.seconds,
              basis: "envelope",
              status: "candidate",
              separation: null,
              point: null,
              allowance,
            });
            continue;
          }
          if (!spend("shapes")) return;
          const margin: number = Math.max(first.margin, second.margin);
          const pair: ICollisionPair = {
            first: first.source.id,
            second: second.source.id,
          };
          let contact: IAutoMovieContactReceipt | null;
          try {
            contact = props.geometry.contact(
              firstShape.collider,
              secondShape.collider,
              props.seconds,
              margin,
            );
          } catch (_error) {
            unavailablePairs.push(pair);
            continue;
          }
          if (contact === null) continue;

          if (contact.separation > margin) continue;
          const basis: "displayed" | "proxy" =
            firstShape.basis === "displayed" && secondShape.basis === "displayed"
              ? "displayed"
              : "proxy";
          const penetration: number = -contact.separation;
          const limit: number = allowance ?? 0;
          let status: IAutoMovieSceneCollision.IFinding["status"] = "candidate";
          if (basis === "proxy") {
            if (penetration > margin) status = "proxy";
          } else if (penetration - margin > limit) status = "confirmed";
          else if (
            allowance !== null &&
            penetration > margin &&
            penetration + margin <= limit
          )
            status = "permitted";
          findings.push({
            ...pair,
            seconds: props.seconds,
            basis,
            status,
            separation: contact.separation,
            point: { ...contact.point },
            allowance,
          });
        }
    }

    /*
     * Visit region pairs only when refinement was requested, building them on
     * first overlap.
     */
    function visitGroupPair(left: ICollisionGroup, right: ICollisionGroup): void {
      if (left.regions === null || right.regions === null) {
        visitParts(left, right);
        return;
      }
      const leftRegions: ICollisionRegion[] = (left.regions ??= regionsOf(left.parts));
      const rightRegions: ICollisionRegion[] = (right.regions ??= regionsOf(right.parts));
      for (const a of leftRegions)
        for (const b of rightRegions) {
          if (!spend("regions")) return;
          if (AutoMovieEngineGeometry.subjectBoxesOverlap(a.bounds, b.bounds)) visitParts(a, b);
          if (budgetExhausted) return;
        }
    }

    for (const [index, left] of groups.entries()) {
      for (let other: number = index + 1; other < groups.length; ++other) {
        const right: ICollisionGroup = groups[other]!;
        if (!spend("groups")) break;
        if (right.bounds.min.x > left.bounds.max.x) break;
        if (AutoMovieEngineGeometry.subjectBoxesOverlap(left.bounds, right.bounds))
          visitGroupPair(left, right);
        if (budgetExhausted) break;
      }
      if (budgetExhausted) break;
    }

    return {
      findings: findings.sort(comparePairs),
      unboundedParts: unboundedParts.sort(AutoMovieEngineText.compareCodeUnits),
      proxyParts: proxyParts.sort(AutoMovieEngineText.compareCodeUnits),
      unavailablePairs: unavailablePairs.sort(comparePairs),
      internalGroups: [...internalGroups.values()].sort(
        (a: IAutoMovieSceneCollision.ICollisionGroup, b: IAutoMovieSceneCollision.ICollisionGroup): number =>
          AutoMovieEngineText.compareCodeUnits(a.id, b.id) ||
          AutoMovieEngineText.compareCodeUnits(a.kind, b.kind),
      ),
      budgetExhausted,
      compared,
    };
  }

  /**
   * Find a sampled depth violation or prove clearance for a certified affine
   * capsule pair, with explicit work and numerical limits.
   *
   * The swept centreline bounds use both endpoints at each end of a cell. Every
   * point of an affine moving segment is a convex combination of those four
   * inputs. Separation of the resulting axis-aligned boxes supplies a lower
   * distance bound. Each ambiguous cell can contribute a sampled witness and
   * split into two cells. The existing segment query only chooses points to
   * verify. Its rounded distance cannot certify a clear interval.
   *
   * @param props A single admitted source interval with no interior trajectory
   *   or allowance knot.
   * @returns Clearance, one sampled violation with its local bracket, or
   *   explicitly incomplete coverage.
   */
  export function measureSweptCapsuleCollision(
    props: IAutoMovieSweptCapsuleCollision.IProps,
  ): IAutoMovieSweptCapsuleCollision.IResult {
    if (
      props.endSeconds <= props.startSeconds ||
      props.maxPenetration < 0 ||
      props.maxIntervals < 0
    )
      throw new Error("Invalid swept collision clock or work limit");

    const { first, second } = props;
    if (first === null || second === null)
      return { success: false, reason: "unsupported-motion", compared: 0 };
    if (!admissible(first) || !admissible(second))
      throw new Error("Invalid affine collision capsule");

    const basis: "displayed" | "proxy" =
      first.basis === "displayed" && second.basis === "displayed"
        ? "displayed"
        : "proxy";
    const radius: number = first.radius + second.radius;

    const upper: number = up(up(radius) - props.maxPenetration);
    const lower: number = Math.max(0, down(down(radius) - props.maxPenetration));
    if (upper <= 0) return { success: true, type: "clear", basis, compared: 0 };

    const cells: ISweepCell[] = [
      {
        start: sample(first, second, 0),
        end: sample(first, second, 1),
      },
    ];
    let compared: number = 0;
    for (let index: number = 0; index < cells.length; ++index) {
      if (compared === props.maxIntervals)
        return { success: false, reason: "budget", compared };

      const cell: ISweepCell = cells[index]!;
      ++compared;
      if (squaredBoxGap(cell) > up(upper * upper)) continue;

      const fraction: number = (cell.start.at + cell.end.at) / 2;
      const startSeconds: number = blend(
        props.startSeconds,
        props.endSeconds,
        cell.start.at,
      );
      const endSeconds: number = blend(
        props.startSeconds,
        props.endSeconds,
        cell.end.at,
      );
      const seconds: number = blend(
        props.startSeconds,
        props.endSeconds,
        fraction,
      );
      if (seconds <= startSeconds || seconds >= endSeconds)
        return { success: false, reason: "precision", compared };

      const middle: ISweepSample = sample(first, second, fraction);
      let witness: IWitness | null;
      try {
        const nearest: IAutoMovieClosestSegmentPoints =
          closestPointsBetweenSegments(
            middle.first[0].value,
            middle.first[1].value,
            middle.second[0].value,
            middle.second[1].value,
          );
        witness = measureWitness(
          middle,
          nearest,
          lower,
          radius,
          first.radius / radius,
        );
      } catch (_error) {
        return { success: false, reason: "precision", compared };
      }

      if (witness !== null)
        return {
          success: true,
          type: basis === "displayed" ? "confirmed" : "proxy",
          seconds,
          startSeconds,
          endSeconds,
          ...witness,
          compared,
        };

      cells.push(
        { start: cell.start, end: middle },
        { start: middle, end: cell.end },
      );
    }
    return { success: true, type: "clear", basis, compared };
  }

  /**
   * Assemble id/reference, primitive/mesh, skeleton (with declared joint axes),
   * gaze, transform, body/profile/affordance and material checks in stable
   * order.
   */
  export function validateModel(
    props: IAutoMovieValidateModel.IProps,
  ): IAutoMovieValidation {
    const path: string = "$input";
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const { model }: { model: IAutoMovieModel } = props;

    const materialIds: Set<string> = new Set(
      model.materials.map((m: IAutoMovieMaterial): string => m.id),
    );
    const boneNames: Set<AutoMovieHumanoidBone> = new Set(
      (model.skeleton?.bones ?? []).map(
        (b: IAutoMovieBone): AutoMovieHumanoidBone => b.bone,
      ),
    );

    validateUniqueValues(
      model.materials.map(
        (m: IAutoMovieMaterial, i: number): [string, string] => [
          m.id,
          `${path}.materials[${i}].id`,
        ],
      ),
      "material id",
      collector,
    );
    validateUniqueValues(
      model.parts.map((p: IAutoMovieModelPart, i: number): [string, string] => [
        p.id,
        `${path}.parts[${i}].id`,
      ]),
      "part id",
      collector,
    );
    validateUniqueValues(
      (model.skeleton?.bones ?? []).map(
        (b: IAutoMovieBone, i: number): [AutoMovieHumanoidBone, string] => [
          b.bone,
          `${path}.skeleton.bones[${i}].bone`,
        ],
      ),
      "skeleton bone",
      collector,
    );
    if (model.skeleton !== null)
      validateSkeletonGraph(model.skeleton, `${path}.skeleton`, collector);

    if (model.parts.length === 0)
      collector.push(
        "type",
        `${path}.parts`,
        "a model needs at least one part",
        model.parts,
      );

    model.parts.forEach((part: IAutoMovieModelPart, i: number): void => {
      const pp: string = `${path}.parts[${i}]`;
      if (part.material !== null && !materialIds.has(part.material))
        collector.push(
          "type",
          `${pp}.material`,
          `material id "${part.material}" does not resolve to any of the model's materials`,
          part.material,
        );
      if (part.attachedBone !== null && !boneNames.has(part.attachedBone))
        collector.push(
          "type",
          `${pp}.attachedBone`,
          `attachedBone "${part.attachedBone}" is not a bone of this model's skeleton`,
          part.attachedBone,
        );
      switch (part.geometry.type) {
        case "primitive":
          validateExtents(part.geometry.shape, `${pp}.geometry.shape`, collector);
          break;
        case "mesh":
          validateMesh(
            part.geometry.mesh,
            `${pp}.geometry.mesh`,
            boneNames,
            collector,
          );
          break;
        case "bicubic-atlas":
          try {
            for (const diagnostic of AutoMovieEngineGeometry.admitBicubicAtlas(part.geometry).diagnostics)
              collector.push(
                "type",
                `${pp}.geometry`,
                diagnostic,
                part.geometry,
                undefined,
                "warning",
              );
          } catch (cause: unknown) {
            collector.push(
              "type",
              `${pp}.geometry`,
              cause instanceof Error ? cause.message : String(cause),
              part.geometry,
            );
          }
          break;
      }
      if (part.transform !== null)
        validateTransformScalars({
          transform: part.transform,
          path: `${pp}.transform`,
          label: "model part transform",
          collector,
        });
      if (
        part.transform !== null &&
        part.attachedBone === null &&
        part.geometry.type === "mesh" &&
        part.geometry.mesh.skin?.method === "dual-quaternion"
      ) {
        // The shader conjugates each joint transform by the part transform, which
        // stays rigid only under a uniform scale.
        const { x, y, z }: { x: number; y: number; z: number } =
          part.transform.scale;
        const tolerance: number =
          1e-9 * Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
        if (Math.abs(x - y) > tolerance || Math.abs(x - z) > tolerance)
          collector.push(
            "range",
            `${pp}.transform.scale`,
            "a dual-quaternion skinned part must scale uniformly",
            part.transform.scale,
          );
      }
    });

    model.skeleton?.bones.forEach((bone: IAutoMovieBone, i: number): void => {
      const bp: string = `${path}.skeleton.bones[${i}]`;
      validateTransformScalars({
        transform: bone.rest,
        path: `${bp}.rest`,
        label: "skeleton bone rest transform",
        collector,
      });
      if (bone.constraint !== null)
        validateJointConstraint(bone.constraint, `${bp}.constraint`, collector);
      if (bone.axes !== undefined)
        for (const issue of validateJointAxesBasis(bone.axes, `${bp}.axes`))
          collector.push("range", issue.path, issue.expected, issue.value);
    });

    if (model.lookAt !== undefined)
      validateLookAt(model.lookAt, model.skeleton, `${path}.lookAt`, collector);

    if (model.body !== null) validateBody(model.body, `${path}.body`, collector);

    const profileValidation: IAutoMovieValidation = validateProfileCapabilities({
      profiles: model.profiles ?? [],
    });
    collector.items.push(
      ...(profileValidation.success
        ? (profileValidation.warnings ?? [])
        : profileValidation.violations),
    );

    const affordances: IAutoMovieAffordance[] | null = model.affordances ?? null;
    if (affordances !== null) {
      validateUniqueValues(
        affordances.map(
          (a: IAutoMovieAffordance, i: number): [string, string] => [
            a.id,
            `${path}.affordances[${i}].id`,
          ],
        ),
        "affordance id",
        collector,
      );
      affordances.forEach((affordance: IAutoMovieAffordance, i: number): void =>
        validateAffordance(affordance, `${path}.affordances[${i}]`, collector),
      );
      validateAffordanceArticulation(
        affordances,
        new Set(model.parts.map((p: IAutoMovieModelPart): string => p.id)),
        `${path}.affordances`,
        collector,
      );
    }

    validateModelImages(model.images, `${path}.images`, collector);

    model.materials.forEach((m: IAutoMovieMaterial, i: number): void => {
      const mp: string = `${path}.materials[${i}]`;
      for (const slot of materialTextureSlots(m))
        validateTextureReference(
          slot.reference,
          `${mp}${slot.path}`,
          slot.colorSpace,
          collector,
        );
      if (m.detailNormalScale !== undefined)
        collector.range(
          `${mp}.detailNormalScale`,
          m.detailNormalScale,
          0,
          Infinity,
          "detail normal scale",
        );
      validateMaterialOverlays(m.overlays, `${mp}.overlays`, collector);
      validateMaterialLobes({
        material: m,
        path: mp,
        parts: model.parts,
        partsPath: `${path}.parts`,
        collector,
      });
      validateMaterialProcedural({
        material: m,
        path: mp,
        parts: model.parts,
        partsPath: `${path}.parts`,
        collector,
      });
      validateMaterialWear(m.wear, `${mp}.wear`, collector);
      collector.range(`${mp}.metallic`, m.metallic, 0, 1, "metallic");
      collector.range(`${mp}.roughness`, m.roughness, 0, 1, "roughness");
      collector.range(`${mp}.opacity`, m.opacity, 0, 1, "opacity");
      if (m.occlusionStrength !== undefined)
        collector.range(
          `${mp}.occlusionStrength`,
          m.occlusionStrength,
          0,
          1,
          "occlusion strength",
        );
      if (m.transmission !== undefined)
        collector.range(
          `${mp}.transmission`,
          m.transmission,
          0,
          1,
          "transmission",
        );
      if (m.ior !== undefined)
        collector.range(`${mp}.ior`, m.ior, 1, Infinity, "index of refraction");
      if (m.thickness !== undefined)
        collector.range(`${mp}.thickness`, m.thickness, 0, Infinity, "thickness");
      if (m.clearcoat !== undefined)
        collector.range(`${mp}.clearcoat`, m.clearcoat, 0, 1, "clearcoat");
      if (m.subsurfaceRadius !== undefined)
        for (const channel of ["r", "g", "b"] as const)
          collector.range(
            `${mp}.subsurfaceRadius.${channel}`,
            m.subsurfaceRadius[channel],
            0,
            Infinity,
            "subsurface radius",
          );
      if (m.alphaCutoff !== undefined) {
        collector.range(`${mp}.alphaCutoff`, m.alphaCutoff, 0, 1, "alpha cutoff");
        if (m.alphaMode !== "mask")
          collector.push(
            "type",
            `${mp}.alphaCutoff`,
            'alpha cutoff is only meaningful when alphaMode is "mask"',
            m.alphaCutoff,
          );
      }
      if (m.alphaMode === "opaque" && m.opacity < 1)
        collector.push(
          "type",
          `${mp}.opacity`,
          "an opaque material must have opacity 1",
          m.opacity,
        );
      const effectiveAlphaMode: "opaque" | "mask" | "blend" =
        m.alphaMode ?? (m.opacity < 1 ? "blend" : "opaque");
      if ((m.transmission ?? 0) > 0 && effectiveAlphaMode !== "opaque")
        collector.push(
          "type",
          `${mp}.transmission`,
          "a transmissive material must use opaque alpha coverage",
          m.transmission,
        );
      validateColor(m.baseColor, `${mp}.baseColor`, collector);
      if (m.emissive !== null)
        validateColor(m.emissive, `${mp}.emissive`, collector);
    });

    return collector.toValidation();
  }

  /**
   * Admit a frame, require every optional dimension present to be positive,
   * admit a surface's drawable outline, then require stack-top extent plan
   * points to span area or point-like kinds to have null extent.
   *
   * An `outline` belongs to a `surface` with a `width` and `depth`; it has at
   * least three finite XZ points, each inside the width by depth rectangle
   * centred on the frame within a nanometre, encloses positive area and is
   * simple, no two of its non-adjacent edges meeting, because the render clips
   * the surface's graphics to it.
   */
  export function validateAffordance(
    affordance: IAutoMovieAffordance,
    path: string,
    collector: IAutoMovieViolationAppendRotationSink,
  ): void {
    validateTransformScalars({
      transform: affordance.frame,
      path: `${path}.frame`,
      label: "affordance frame",
      collector,
    });

    // Every optional dimension an action law reads is a positive length or angle.
    for (const name of DIMENSIONS) {
      const value: number | undefined = affordance[name];
      const openingRadius: boolean =
        name === "radius" && affordance.kind === "circular-aperture";
      if (
        openingRadius
          ? value === undefined || value <= 0
          : value !== undefined && value <= 0
      )
        collector.push(
          "range",
          `${path}.${name}`,
          `affordance ${name} must be > 0, but was ${value}`,
          value,
        );
    }

    if (affordance.outline !== undefined)
      validateOutline(
        affordance,
        affordance.outline,
        `${path}.outline`,
        collector,
      );

    if (affordance.kind !== "stack-top") {
      if (affordance.extent !== null)
        collector.push(
          "type",
          `${path}.extent`,
          `a "${affordance.kind}" affordance is point-like and must have extent null`,
          affordance.extent,
        );
      return;
    }

    const extent: IAutoMovieVector3[] | null = affordance.extent;
    if (extent === null) {
      collector.push(
        "type",
        `${path}.extent`,
        'a "stack-top" affordance needs an extent polygon (the supporting face)',
        extent,
      );
      return;
    }
    if (extent.length < 3)
      collector.push(
        "type",
        `${path}.extent`,
        `a stack-top extent needs at least 3 points, but had ${extent.length}`,
        extent.length,
      );
    if (extent.length >= 3 && convexHull2D(extent).length < 3)
      collector.push(
        "type",
        `${path}.extent`,
        "stack-top extent points are collinear: they enclose no area",
        extent,
      );
  }

  /**
   * Check sparse motion cues for members of participating compiled formations.
   *
   * Each cue lists one or more unique, nonnegative safe integer slot ordinals
   * below the formation count. Promoted slots use their actor's motion channel.
   * A malformed list produces one diagnostic at its slots path alongside any
   * independent findings for the cue.
   */
  export function validateAutoMovieFormationSlotMotions(
    contract: Pick<
      IAutoMovieShotContract,
      "id" | "participants" | "durationSeconds"
    >,
    value: IAutoMovieValidateFormationSlotMotions.IValue,
  ): IAutoMovieDiagnostic[] {
    const diagnostics: IAutoMovieDiagnostic[] = [];
    function fail(field: string, expectation: string): void {
      diagnostics.push(engineDiagnostic(contract.id, field, expectation));
    }
    const cues: readonly IAutoMovieFormationSlotMotion[] =
      value.formationSlotMotions;
    if (cues.length > 256)
      fail(
        "formationSlotMotions",
        "must contain at most 256 sparse per-member cues",
      );
    const named: number = cues.reduce(
      (sum: number, cue: IAutoMovieFormationSlotMotion): number =>
        sum + cue.slots.length,
      0,
    );
    if (named > FORMATION_SLOT_EXCEPTION_LIMIT)
      fail(
        "formationSlotMotions",
        `must single out at most ${FORMATION_SLOT_EXCEPTION_LIMIT} members in one shot rather than author a curve per member`,
      );
    const ids: Set<string> = new Set<string>();
    const participating: Set<string> = new Set(
      contract.participants.flatMap(
        (participant: IAutoMovieShotParticipant): string[] =>
          participant.kind === "formation" ? [participant.id] : [],
      ),
    );
    const compiledById: Map<
      string,
      Pick<IAutoMovieCompiledFormation, "id" | "count" | "heroes">
    > = new Map(
      value.formations.map(
        (
          formation: Pick<IAutoMovieCompiledFormation, "id" | "count" | "heroes">,
        ): [
          string,
          Pick<IAutoMovieCompiledFormation, "id" | "count" | "heroes">,
        ] => [formation.id, formation],
      ),
    );
    // Keyed by formation and then by slot rather than by formation alone, because
    // two members of one crowd doing different things at the same second is the
    // whole point of the channel. One member doing two things at once is not.
    // Nested rather than joined into one string key, because a formation id is
    // author-chosen text and any separator picked to join them is one an id may
    // legitimately contain.
    const priorBySlot: Map<
      string,
      Map<number, IAutoMovieFormationSlotMotion>
    > = new Map<string, Map<number, IAutoMovieFormationSlotMotion>>();
    for (const cue of [...cues].sort(
      (
        left: IAutoMovieFormationSlotMotion,
        right: IAutoMovieFormationSlotMotion,
      ): number =>
        AutoMovieEngineText.compareCodeUnits(left.formation, right.formation) ||
        left.start - right.start ||
        AutoMovieEngineText.compareCodeUnits(left.id, right.id),
    )) {
      if (ids.has(cue.id))
        fail(
          `formationSlotMotion:${cue.id || "(blank)"}`,
          "must have one id unique inside the shot",
        );
      ids.add(cue.id);
      const compiled:
        | Pick<IAutoMovieCompiledFormation, "id" | "count" | "heroes">
        | undefined = compiledById.get(cue.formation);
      if (participating.has(cue.formation) === false || compiled === undefined)
        fail(
          `formationSlotMotion:${cue.id}.formation`,
          `must reference participating compiled formation "${cue.formation}"`,
        );
      if (
        cue.start < 0 ||
        cue.end <= cue.start ||
        cue.end > contract.durationSeconds
      )
        fail(
          `formationSlotMotion:${cue.id}.time`,
          `must be one positive interval inside 0..${contract.durationSeconds}s`,
        );
      const slots: Set<number> = new Set(cue.slots);
      let validSlots: boolean = slots.size > 0 && slots.size === cue.slots.length;
      for (const slot of slots)
        if (slot < 0 || (compiled !== undefined && slot >= compiled.count)) {
          validSlots = false;
          break;
        }
      if (!validSlots)
        fail(
          `formationSlotMotion:${cue.id}.slots`,
          `must name at least one unique slot inside 0..${(compiled?.count ?? 0) - 1}`,
        );
      // A promoted hero is already an explicit scene node with a full authoring
      // surface of its own. Letting this channel move one too would give a member
      // two owners writing the same transform, and the frame would show whichever
      // wrote last.
      const heroes: IAutoMovieCompiledFormationHero[] = (
        compiled?.heroes ?? []
      ).filter((hero: IAutoMovieCompiledFormationHero): boolean =>
        slots.has(hero.slot),
      );
      if (heroes.length !== 0)
        fail(
          `formationSlotMotion:${cue.id}.slots`,
          `must not name slots promoted to named actors (${heroes
            .map(
              (hero: IAutoMovieCompiledFormationHero): string =>
                `${hero.slot} is "${hero.actor}"`,
            )
            .join(", ")}); author those on the actor instead`,
        );
      for (const [name, state] of [
        ["from", cue.from],
        ["to", cue.to],
      ] as const) {
        if (
          [state.offset.x, state.offset.y, state.offset.z].some(
            (number: number): boolean => Math.abs(number) > 1_000_000_000,
          ) ||
          Math.abs(state.facingOffsetDeg) > 360_000
        )
          fail(
            `formationSlotMotion:${cue.id}.${name}`,
            "must keep offset inside +/-1000000000m and facing inside +/-360000 degrees",
          );
      }
      if (!validSlots) continue;
      const priorSlots: Map<number, IAutoMovieFormationSlotMotion> =
        priorBySlot.get(cue.formation) ??
        new Map<number, IAutoMovieFormationSlotMotion>();
      priorBySlot.set(cue.formation, priorSlots);
      for (const slot of slots) {
        const prior: IAutoMovieFormationSlotMotion | undefined =
          priorSlots.get(slot);
        if (prior !== undefined && prior !== cue && cue.start < prior.end)
          fail(
            `formationSlotMotion:${cue.id}.start`,
            `must not overlap prior cue "${prior.id}" on slot ${slot} ending at ${prior.end}s`,
          );
        priorSlots.set(slot, cue);
      }
    }
    return diagnostics;
  }

  /**
   * A follower's travel at its leader's travel, by the rule its `follows`
   * declares: the leader's travel times `ratio`, or the piecewise-linear
   * interpolation of `table`.
   *
   * A leader's travel outside the table's first and last inputs takes the
   * nearer end's output; engine admission requires a table to cover the
   * leader's whole range, so an admitted model never reaches that case.
   * Interior reads reorder the arithmetic when an intermediate width or product
   * loses range.
   *
   * @param follows The follower's rule.
   * @param leader The leader's travel, in its kind's unit.
   * @returns The follower's travel, in its kind's unit.
   */
  export function affordanceFollowedTravel(
    follows: IAutoMovieAffordanceCoupling,
    leader: number,
  ): number {
    if (follows.type === "ratio") return follows.ratio * leader;
    const table: IAutoMovieAffordanceCoupling.IBoundedPoint[] = follows.table;
    if (leader <= table[0]!.leader) return table[0]!.follower;
    if (leader >= table[table.length - 1]!.leader)
      return table[table.length - 1]!.follower;

    // The last row at or before the leader's travel, and the next.
    let low: number = 0;
    let high: number = table.length - 1;
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (table[middle]!.leader <= leader) low = middle;
      else high = middle;
    }
    const { leader: x0, follower: y0 } = table[low]!;
    const { leader: x1, follower: y1 } = table[high]!;
    if (leader === x0) return y0;
    return interpolateAffordanceTravel(x0, x1, y0, y1, leader);
  }

  /**
   * The unique leader travel that gives a requested follower travel.
   *
   * @param follows The coupling, in each articulation's travel unit.
   * @param follower The requested follower travel.
   * @param domain The leader's legal range, when known. Its forward images
   *   admit and recover the exact endpoints before inverse arithmetic can round
   *   outside them.
   * @returns The leader travel, or null for a zero ratio, a malformed or
   *   non-monotone table, an inverse that overflows binary64, or a request
   *   outside the table's image. This does not grant permission to drive a
   *   follower; `reversible` grants that at the state boundary.
   */
  export function affordanceLeadingTravel(
    follows: IAutoMovieAffordanceCoupling,
    follower: number,
    domain?: IAutoMovieAffordanceTravelRange.IResult,
  ): number | null {
    if (follows.type === "ratio") {
      if (follows.ratio === 0) return null;
      if (domain !== undefined) {
        const end: number | null | undefined = endpoint(
          follows,
          follower,
          domain,
          Math.sign(follows.ratio),
        );
        if (end !== undefined) return end;
      }
      const leader: number = follower / follows.ratio;
      const image: number = affordanceFollowedTravel(follows, leader);
      // A quotient whose forward image overflows binary64 does not invert the
      // requested travel.
      return Math.abs(image) !== Infinity ? leader : null;
    }
    const table: IAutoMovieAffordanceCoupling.IBoundedPoint[] = follows.table;
    if (table.length < 2) return null;
    const first = table[0]!;
    const last = table[table.length - 1]!;
    const direction: number = Math.sign(last.follower - first.follower);
    if (direction === 0) return null;
    for (let k: number = 1; k < table.length; k++) {
      const previous = table[k - 1]!;
      const row = table[k]!;
      const inputSpan: number = usableSpan(previous.leader, row.leader);
      const outputSpan: number =
        direction * usableSpan(previous.follower, row.follower);
      // Interpolation divides by both spans, so each must be positive and
      // bounded for the strictly monotone segment to invert.
      if (
        inputSpan <= 0 ||
        inputSpan === Infinity ||
        outputSpan <= 0 ||
        outputSpan === Infinity
      )
        return null;
    }
    if (domain !== undefined) {
      const end: number | null | undefined = endpoint(
        follows,
        follower,
        domain,
        direction,
      );
      if (end !== undefined) return end;
    }
    if (
      direction * (follower - first.follower) < 0 ||
      direction * (follower - last.follower) > 0
    )
      return null;
    if (follower === first.follower) return first.leader;
    if (follower === last.follower) return last.leader;

    // Strictly monotone outputs bracket one segment, even for decreasing maps.
    let low: number = 0;
    let high: number = table.length - 1;
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (direction * (table[middle]!.follower - follower) <= 0) low = middle;
      else high = middle;
    }
    const { leader: x0, follower: y0 } = table[low]!;
    const { leader: x1, follower: y1 } = table[high]!;
    if (follower === y0) return x0;
    if (follower === y1) return x1;
    const leader: number = interpolateAffordanceTravel(y0, y1, x0, x1, follower);
    // An interpolated leader that overflowed binary64 is not a travel.
    return Math.abs(leader) !== Infinity ? leader : null;
  }

  /**
   * The travel range of an articulation affordance, in its kind's unit: degrees
   * for a `hinge`, `knob`, `crank` and `wheel`, metres for a `slider`,
   * `button`, `pedal` and `trigger`.
   *
   * A `wheel` turns `travel` to either side, a `crank` without `travel` has no
   * limit, a `hinge`, `knob` or `slider` runs from minus its `reverse` to
   * `travel`, and every other kind runs from 0 to `travel`, as
   * `IAutoMovieAffordance.travel` and `reverse` state; without `reverse` the
   * least travel is 0, the one-way articulation. An articulation without
   * `travel` other than a crank does not move forward, so its greatest travel
   * is 0. The kind is not checked: the caller passes an articulation.
   *
   * @param affordance The articulation.
   * @returns The least and greatest travel; null for an end without a limit.
   */
  export function affordanceTravelRange(
    affordance: IAutoMovieAffordance,
  ): IAutoMovieAffordanceTravelRange.IResult {
    const travel: number | null = affordance.travel ?? null;
    if (affordance.kind === "crank" && travel === null)
      return { minimum: null, maximum: null };
    if (affordance.kind === "wheel" && travel !== null)
      return { minimum: -travel, maximum: travel };
    return {
      minimum:
        REVERSIBLE.has(affordance.kind) && affordance.reverse !== undefined
          ? -affordance.reverse
          : 0,
      maximum: travel ?? 0,
    };
  }

  /**
   * Sample FK within valid support windows, project a single-bone or weighted
   * joint-position center onto XZ, and warn beyond the support hull plus a
   * finite nonnegative margin in metres. Invalid rates and margins give range
   * findings.
   */
  export function validateBalanceSupport(
    props: IAutoMovieValidateBalanceSupport.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const suppressed: boolean = props.physicsIntent !== undefined;
    const sampleRate: number =
      props.sampleRate === undefined ? DEFAULT_SAMPLE_RATE : props.sampleRate;
    const path: string = props.path ?? "$input";
    const skeletonBones: Set<AutoMovieHumanoidBone> = new Set(
      props.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );
    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(
      props.skeleton,
    );
    const reachableBones: Set<AutoMovieHumanoidBone> = AutoMovieEngineKinematics.reachableBoneNames(
      props.skeleton,
      topology,
    );

    const sampleRateValid: boolean = admitMotionSampleRate(
      collector,
      path,
      sampleRate,
    );

    for (const [supportIndex, support] of props.supports.entries()) {
      const sp: string = `${path}.supports[${supportIndex}]`;
      const centerBone: AutoMovieHumanoidBone | undefined = support.centerBone;
      const margin: number = support.margin ?? DEFAULT_MARGIN;
      // A single-bone override is validated for membership/reachability; the
      // default whole-body COM reads every resolved bone and needs no such gate.
      const centerMissing: boolean =
        centerBone !== undefined && !skeletonBones.has(centerBone);
      // A declared-but-detached bone (its parent chain never reaches a root) is
      // never returned by FK, so reading its resolved position would crash rather
      // than report the malformed rig. Gate on FK-reachability, not just
      // declaration.
      const centerUnreachable: boolean =
        centerBone !== undefined &&
        skeletonBones.has(centerBone) &&
        !reachableBones.has(centerBone);
      const emptySupport: boolean = support.supportBones.length === 0;
      let missingSupport: boolean = false;
      let unreachableSupport: boolean = false;
      const temporalInvalid: boolean = support.end <= support.start;
      const marginInvalid: boolean = margin < 0;

      if (centerMissing)
        collector.push(
          "type",
          `${sp}.centerBone`,
          CENTER_BONE_EXPECTED,
          centerBone,
        );
      if (centerUnreachable)
        collector.push(
          "type",
          `${sp}.centerBone`,
          CENTER_BONE_REACHABLE,
          centerBone,
        );
      if (emptySupport)
        collector.push(
          "type",
          `${sp}.supportBones`,
          SUPPORT_BONES_EXPECTED,
          support.supportBones,
        );
      for (const bone of support.supportBones) {
        if (!skeletonBones.has(bone)) {
          missingSupport = true;
          collector.push(
            "type",
            `${sp}.supportBones`,
            SUPPORT_BONE_EXPECTED,
            bone,
          );
        } else if (!reachableBones.has(bone)) {
          unreachableSupport = true;
          collector.push(
            "type",
            `${sp}.supportBones`,
            SUPPORT_BONE_REACHABLE,
            bone,
          );
        }
      }
      if (temporalInvalid)
        collector.push(
          "temporal",
          sp,
          `support window must have end > start, but was [${support.start}, ${support.end}]`,
          { start: support.start, end: support.end },
        );
      if (marginInvalid)
        collector.push("range", `${sp}.margin`, MARGIN_EXPECTED, margin);
      if (
        !sampleRateValid ||
        centerMissing ||
        centerUnreachable ||
        emptySupport ||
        missingSupport ||
        unreachableSupport ||
        temporalInvalid ||
        marginInvalid
      )
        continue;

      // The engine's shared sampling grid (endpoint-inclusive, end-clamped):
      // the same clock footskate/ground/self-intersection step, so the physics
      // validators can never drift onto different frame boundaries.
      const times: number[] = AutoMovieEngineMotionSampling.windowSampleTimes(
        support.start,
        support.end,
        sampleRate,
      );
      for (
        let sampleIndex: number = 0;
        sampleIndex < times.length;
        sampleIndex++
      ) {
        const time: number = times[sampleIndex]!;
        const resolved: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map<
          AutoMovieHumanoidBone,
          IAutoMovieVector3
        >();
        const pose: IAutoMovieResolvedBone[] =
          AutoMovieEngineKinematics.resolvePose(
            AutoMovieEngineMotionSampling.samplePose(props.motion, time),
            props.skeleton,
            props.jointAxes,
            props.restFrames,
            topology,
          );
        for (const bone of pose) resolved.set(bone.bone, bone.worldPosition);
        const centerPosition: IAutoMovieVector3 =
          centerBone === undefined
            ? weightedCenterOfMass(resolved)
            : (resolved.get(centerBone) as IAutoMovieVector3);
        // A real convex hull of the support contacts, so a mis-ordered or
        // non-convex support list can no longer be misclassified. Handles the
        // 1-/2-/many-point cases uniformly (a lone contact or a collinear pair
        // collapses to a point/segment inside the hull query).
        const hull: IAutoMovieVector3[] = convexHull2D(
          support.supportBones.map(
            (bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
              resolved.get(bone)!,
          ),
        );
        const distance: number = pointHullDistance(centerPosition, hull);
        if (distance > margin && !suppressed) {
          const roundedMargin: number = roundToThousandths(margin);
          const roundedTime: number = roundToThousandths(time);
          const overshoot: number = distance - margin;
          const expected: string = `center-of-mass projection must stay within support hull margin ${roundedMargin}m at t=${roundedTime}s (a pose may be deliberately off-balance; mark physicsIntent if it is intended)`;
          const violationPath: string = `${sp}.samples[${sampleIndex}].centerOfMass.supportDistance`;
          collector.warn("physics", violationPath, expected, distance, overshoot);
        }
      }
    }

    const validation: IAutoMovieValidation = collector.toValidation();
    return validation;
  }

  /**
   * Admit clip duration, track uniqueness, channel addressing and shared
   * sampler track-shape faults.
   */
  export function validateClipArtifact(
    clip: IAutoMovieClip,
    path: string,
    violations: IAutoMovieConstraintViolation[],
    channelGate: IAutoMovieClipChannelGate = validateHonorableChannel,
  ): void {
    validateRange(
      clip.duration,
      `${path}.duration`,
      0,
      Infinity,
      "clip duration",
      violations,
      false,
    );
    validateUniqueBy(
      clip.tracks.map(
        (
          track: IAutoMovieTrack,
          index: number,
        ): { id: string; path: string } => ({
          id: `${track.channel.kind}:${JSON.stringify(track.channel)}`,
          path: `${path}.tracks[${index}].channel`,
        }),
      ),
      "clip track channel",
      violations,
    );
    clip.tracks.forEach((track: IAutoMovieTrack, i: number): void => {
      const trackPath: string = `${path}.tracks[${i}]`;
      channelGate(track.channel, `${trackPath}.channel`, violations);
      for (const fault of clipTrackShapeFaults(track, clip.duration))
        pushViolation(
          violations,
          fault.kind,
          `${trackPath}.${fault.field}`,
          `track ${fault.message}`,
          fault.value,
        );
    });
  }

  /**
   * Append every out-of-range linear RGBA field and contradictory display
   * label. RGB and non-null alpha must be within [0,1]. Hex is null or #RRGGBB
   * and, when present, must equal the quantized sRGB encoding of the linear RGB
   * values, ignoring letter case. Alpha does not enter that display swatch.
   *
   * It reports individual fields below `path`, without mutating or decoding the
   * label into the authoritative numeric channels. An out-of-range RGB triple
   * skips only the dependent label-consistency check.
   *
   * @param color The color record.
   * @param path Prefix used for every field finding.
   * @param collector Caller-owned sink receiving findings in RGB, alpha, hex
   *   order.
   */
  export function validateColor(
    color: IAutoMovieColor,
    path: string,
    collector: IAutoMovieViolationAppendRangeItemsSink,
  ): void {
    const beforeRgb: number = collector.items.length;
    for (const channel of ["r", "g", "b"] as const)
      collector.range(`${path}.${channel}`, color[channel], 0, 1, channel);
    const validRgb: boolean = collector.items.length === beforeRgb;
    if (color.a !== null) collector.range(`${path}.a`, color.a, 0, 1, "a");
    if (color.hex === null) return;
    if (!HEX_COLOR_PATTERN.test(color.hex)) {
      collector.push(
        "type",
        `${path}.hex`,
        "hex must be null or a #RRGGBB color label",
        color.hex,
      );
      return;
    }
    if (validRgb) {
      const expected: string = linearColorToSrgbHex({
        r: color.r,
        g: color.g,
        b: color.b,
      });
      if (color.hex.toLowerCase() !== expected)
        collector.push(
          "type",
          `${path}.hex`,
          `hex must match the linear RGB channels encoded as ${expected}, but was "${color.hex}"`,
          color.hex,
        );
    }
  }

  /**
   * Compare every prior-end actor to the incoming opening for missing presence,
   * Euclidean drift, facing angle and persistent mount changes.
   */
  export function validateContinuity(
    props: IAutoMovieValidateContinuity.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    const tolerances: IAutoMovieContinuityTolerances | null =
      readContinuityTolerances(
        props.positionTolerance,
        props.facingToleranceDeg,
        "$input",
        collector,
      );
    if (tolerances === null) return collector.toValidation();
    compareContinuityBoundary(
      props.previous,
      props.opening,
      "$input",
      tolerances,
      collector,
    );
    return collector.toValidation();
  }

  /**
   * Report each reference in a list that resolves to no declared id or repeats
   * an earlier one.
   *
   * Reference `i` is checked at `<path>[i]`: one that is not in `targets` gets
   * a `type` violation `<label> "<id>" does not resolve`, and one equal to an
   * earlier entry gets a `type` violation `<label> "<id>" is duplicated`. A
   * reference that is both gets both.
   *
   * @param references Referenced ids, in authored order.
   * @param targets Ids the references may name, usually from
   *   {@link collectDeclaredIds}.
   * @param path Violation path of the reference list itself.
   * @param label Name of the referenced record in the messages.
   * @param collector Sink that receives the violations.
   */
  export function validateDeclaredReferences(
    references: readonly string[],
    targets: ReadonlySet<string>,
    path: string,
    label: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const seen: Set<string> = new Set();
    references.forEach((reference: string, index: number): void => {
      if (!targets.has(reference))
        collector.push(
          "type",
          `${path}[${index}]`,
          `${label} "${reference}" does not resolve`,
          reference,
        );
      if (seen.has(reference))
        collector.push(
          "type",
          `${path}[${index}]`,
          `${label} "${reference}" is duplicated`,
          reference,
        );
      seen.add(reference);
    });
  }

  /**
   * Convert validateExpression's collected violations into the canonical
   * validation result.
   */
  export function validateExpressionResult(
    expression: IAutoMovieExpression,
  ): IAutoMovieValidation {
    return validateExpression({ expression }).toValidation();
  }

  /**
   * Resolve end/opening states in playback order and compare adjacent beat
   * boundaries for advisory discontinuity.
   */
  export function validateFilmContinuity(
    props: IAutoMovieValidateFilmContinuity.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const tolerances: IAutoMovieContinuityTolerances | null =
      readContinuityTolerances(
        props.positionTolerance,
        props.facingToleranceDeg,
        "$input",
        collector,
      );
    if (tolerances === null || props.beats.length < 2)
      return collector.toValidation();

    const snapshots: IBeatBoundary[] = props.beats.map(
      (
        beat: IAutoMovieResolveBeatProps,
      ): { end: IAutoMovieBeatEndState; opening: IAutoMovieBeatEndState } => ({
        end: AutoMovieEngineBeat.resolveBeatEnd(beat),
        opening: AutoMovieEngineBeat.resolveBeatOpening(beat),
      }),
    );
    for (let i: number = 1; i < snapshots.length; ++i)
      compareContinuityBoundary(
        snapshots[i - 1]!.end,
        snapshots[i]!.opening,
        `$input.beats[${i}]`,
        tolerances,
        collector,
      );
    return collector.toValidation();
  }

  /**
   * Sample admitted contact windows, resolve FK and warn when adjacent foot XZ
   * displacement divided by elapsed seconds exceeds the declared speed. Rates
   * must be positive and contact speed limits nonnegative.
   */
  export function validateFootSkate(
    props: IAutoMovieValidateFootSkate.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const suppressed: boolean = props.physicsIntent !== undefined;
    const sampleRate: number = props.sampleRate ?? DEFAULT_SAMPLE_RATE;
    const path: string = props.path ?? "$input";
    const skeletonBones: Set<AutoMovieHumanoidBone> = new Set(
      props.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );
    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(
      props.skeleton,
    );
    const reachableBones: Set<AutoMovieHumanoidBone> = AutoMovieEngineKinematics.reachableBoneNames(
      props.skeleton,
      topology,
    );

    const sampleRateValid: boolean = admitMotionSampleRate(
      collector,
      path,
      sampleRate,
    );

    props.contacts.forEach(
      (contact: IAutoMovieFootContactWindow, contactIndex: number): void => {
        const cp: string = `${path}.contacts[${contactIndex}]`;
        const maxHorizontalSpeed: number =
          contact.maxHorizontalSpeed ?? DEFAULT_MAX_HORIZONTAL_SPEED;
        const speedInvalid: boolean = maxHorizontalSpeed < 0;
        const temporalInvalid: boolean = contact.end <= contact.start;

        if (!skeletonBones.has(contact.bone))
          collector.push(
            "type",
            `${cp}.bone`,
            `contact bone "${contact.bone}" must exist in the target skeleton`,
            contact.bone,
          );
        // A declared-but-detached bone (its parent chain never reaches a root) is
        // never returned by FK, so reading its resolved position would crash rather
        // than report the malformed rig. Gate on FK-reachability, not just
        // declaration, and skip sampling when it is unreachable.
        const boneUnreachable: boolean =
          skeletonBones.has(contact.bone) && !reachableBones.has(contact.bone);
        if (boneUnreachable)
          collector.push(
            "type",
            `${cp}.bone`,
            `contact bone "${contact.bone}" is declared but not reachable from a root bone via forward kinematics`,
            contact.bone,
          );
        if (temporalInvalid)
          collector.push(
            "temporal",
            cp,
            `contact window must have end > start, but was [${contact.start}, ${contact.end}]`,
            { start: contact.start, end: contact.end },
          );
        if (speedInvalid)
          collector.push(
            "range",
            `${cp}.maxHorizontalSpeed`,
            `maxHorizontalSpeed must be >= 0, but was ${maxHorizontalSpeed}`,
            maxHorizontalSpeed,
          );
        if (
          !skeletonBones.has(contact.bone) ||
          boneUnreachable ||
          temporalInvalid ||
          speedInvalid ||
          !sampleRateValid
        )
          return;

        const samples: ITimedPosition[] = sampleWindow(
          props.motion,
          props.skeleton,
          contact,
          sampleRate,
          props.jointAxes,
          props.restFrames,
          topology,
        );
        for (let index: number = 1; index < samples.length; index++) {
          const previous: ITimedPosition = samples[index - 1]!;
          const current: ITimedPosition = samples[index]!;
          const speed: number = horizontalSpeed(previous, current);
          if (speed > maxHorizontalSpeed && !suppressed)
            collector.warn(
              "physics",
              `${cp}.samples[${index}].${contact.bone}.horizontalSpeed`,
              `${contact.bone} planted horizontal speed must stay <= ${maxHorizontalSpeed}m/s between t=${roundToThousandths(previous.time)}s and t=${roundToThousandths(current.time)}s (a planted foot usually should not skate; mark physicsIntent if the slide is deliberate)`,
              speed,
              speed - maxHorizontalSpeed,
            );
        }
      },
    );

    return collector.toValidation();
  }

  /**
   * Sample FK and compare configured foot points and valid capsule endpoints to
   * scalar/height-source ground minus tolerance. A nonpositive rate yields a
   * range finding before the pose sweep.
   */
  export function validateGroundContact(
    props: IAutoMovieValidateGroundContact.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const suppressed: boolean = props.physicsIntent !== undefined;
    const footBones: readonly AutoMovieHumanoidBone[] =
      props.footBones ?? DEFAULT_FOOT_BONES;
    const tolerance: number = props.tolerance ?? 0;
    const sampleRate: number = props.sampleRate ?? 24;
    const path: string = props.path ?? "$input";
    const groundAt: (x: number, z: number) => number = AutoMovieEngineSpace.groundFunction(
      props.groundY ?? 0,
    );
    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(
      props.skeleton,
    );

    // Capsule endpoints are gated up front, exactly like the self-intersection
    // and body-collision validators: a detached or missing endpoint is an error,
    // never a silent skip, so the sweep only ever reads FK-resolved positions.
    const capsules: readonly IAutoMovieCapsuleProxy[] = props.capsules ?? [];
    const skeletonBones: Set<AutoMovieHumanoidBone> = new Set(
      props.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );
    const reachableBones: Set<AutoMovieHumanoidBone> = AutoMovieEngineKinematics.reachableBoneNames(
      props.skeleton,
      topology,
    );
    const capsuleValid: boolean[] = capsules.map(
      (capsule: IAutoMovieCapsuleProxy, capsuleIndex: number): boolean =>
        validateCapsule(
          capsule,
          `${path}.capsules[${capsuleIndex}]`,
          skeletonBones,
          reachableBones,
          collector,
        ),
    );

    const rateValid: boolean = admitMotionSampleRate(collector, path, sampleRate);
    if (!rateValid) return collector.toValidation();

    AutoMovieEngineMotionSampling.sampleTimes(props.motion.duration, sampleRate).forEach(
      (time: number, index: number): void => {
        const resolved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
          new Map(
            AutoMovieEngineKinematics.resolvePose(
              AutoMovieEngineMotionSampling.samplePose(props.motion, time),
              props.skeleton,
              props.jointAxes,
              props.restFrames,
              topology,
            ).map(
              (
                bone: IAutoMovieResolvedBone,
              ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [
                bone.bone,
                bone,
              ],
            ),
          );
        for (const bone of footBones) {
          const foot: IAutoMovieResolvedBone | undefined = resolved.get(bone);
          if (foot === undefined) continue;
          const y: number = foot.worldPosition.y;
          const ground: number = groundAt(
            foot.worldPosition.x,
            foot.worldPosition.z,
          );
          const minY: number = ground - tolerance;
          if (y < minY && !suppressed)
            collector.warn(
              "physics",
              `${path}.samples[${index}].${bone}.worldPosition.y`,
              `${bone} world y must stay >= ${minY} at t=${roundToThousandths(time)}s (ground ${ground}, tolerance ${tolerance}; a foot usually should not pass through the ground; mark physicsIntent if it is deliberate)`,
              y,
              minY - y,
            );
        }

        capsules.forEach(
          (capsule: IAutoMovieCapsuleProxy, capsuleIndex: number): void => {
            if (!capsuleValid[capsuleIndex]) return;
            // Penetration is linear along a straight capsule over a flat plane or a
            // linear ramp, so its deepest point is at an endpoint: sampling both
            // ends against the (possibly sloped) ground finds the worst dip exactly
            // for a single surface and closely for a heightfield.
            const worst: IGroundPenetration = [capsule.from, capsule.to].reduce(
              (
                deepest: IGroundPenetration | null,
                endpoint: AutoMovieHumanoidBone,
              ): IGroundPenetration => {
                const position: IAutoMovieVector3 =
                  resolved.get(endpoint)!.worldPosition;
                const surfaceY: number = position.y - capsule.radius;
                const minY: number = groundAt(position.x, position.z) - tolerance;
                const candidate: IGroundPenetration = {
                  surfaceY,
                  minY,
                  depth: minY - surfaceY,
                };
                return deepest === null || candidate.depth > deepest.depth
                  ? candidate
                  : deepest;
              },
              null,
            )!;
            if (worst.depth > 0 && !suppressed)
              collector.warn(
                "physics",
                `${path}.samples[${index}].capsules[${capsuleIndex}].lowestY`,
                `capsule (${capsule.from} to ${capsule.to}) lowest surface y must stay >= ${roundToThousandths(worst.minY)} at t=${roundToThousandths(time)}s (radius ${capsule.radius}, tolerance ${tolerance}; a body part usually should not pass through the ground; mark physicsIntent if it is deliberate)`,
                worst.surfaceY,
                worst.depth,
              );
          },
        );
      },
    );

    return collector.toValidation();
  }

  /**
   * Admit the motion's skeleton, positive duration, ordered in-range times,
   * bezier controls, frame pose/expression and adjacent-axis speed.
   */
  export function validateMotion(
    props: IAutoMovieValidateMotion.IProps,
  ): IAutoMovieValidation {
    const path: string = "$input";
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const {
      motion,
      skeleton,
    }: { motion: IAutoMovieMotion; skeleton: IAutoMovieSkeleton } = props;

    if (motion.skeleton !== skeleton.id)
      collector.push(
        "type",
        `${path}.skeleton`,
        `motion skeleton "${motion.skeleton}" does not match target skeleton "${skeleton.id}"`,
        motion.skeleton,
      );
    if (motion.duration <= 0)
      collector.push(
        "temporal",
        `${path}.duration`,
        `motion duration must be > 0 seconds, but was ${motion.duration}`,
        motion.duration,
      );
    if (motion.keyframes.length < 2)
      collector.push(
        "temporal",
        `${path}.keyframes`,
        `motion must have at least two keyframes, but had ${motion.keyframes.length}`,
        motion.keyframes.length,
      );

    let previousTime: number = -Infinity;
    motion.keyframes.forEach((kf: IAutoMovieKeyframe, i: number): void => {
      const kp: string = `${path}.keyframes[${i}]`;
      if (kf.time < 0 || kf.time > motion.duration)
        collector.push(
          "temporal",
          `${kp}.time`,
          `keyframe time must be within [0, ${motion.duration}]s, but was ${kf.time}`,
          kf.time,
        );
      if (kf.time <= previousTime)
        collector.push(
          "temporal",
          `${kp}.time`,
          `keyframe times must strictly increase; ${kf.time} is not greater than the previous ${previousTime}`,
          kf.time,
        );
      validateKeyframeBezier(kf, kp, collector);

      validatePose({ pose: kf.pose, skeleton, path: `${kp}.pose`, collector });
      if (kf.expression !== null)
        validateExpression({
          expression: kf.expression,
          path: `${kp}.expression`,
          collector,
        });

      if (i > 0) checkAngularSpeed(motion, i, kp, collector);
      previousTime = kf.time;
    });

    return collector.toValidation();
  }

  /**
   * Expose validatePose's collector as a finished success/failure report for
   * the supplied rig.
   */
  export function validatePoseResult(
    pose: IAutoMoviePose,
    skeleton: IAutoMovieSkeleton,
  ): IAutoMovieValidation {
    return validatePose({ pose, skeleton }).toValidation();
  }

  /**
   * Admit profile id/name uniqueness and mountable/destructible trait fields:
   * seats/payload, durability and impact-body coefficients.
   */
  export function validateProfileCapabilities(
    props: IAutoMovieValidateProfileCapabilities.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const profileIds: Set<string> = new Set<string>();
    for (const [profileIndex, profile] of props.profiles.entries()) {
      const path: string = `$input.profiles[${profileIndex}]`;
      nonBlank(profile.name, `${path}.name`, "profile name", collector);
      unique(profileIds, profile.id, `${path}.id`, "profile id", collector);
      const traitKinds: Set<string> = new Set<string>();
      for (const [traitIndex, trait] of (profile.traits ?? []).entries()) {
        const traitPath: string = `${path}.traits[${traitIndex}]`;
        unique(
          traitKinds,
          trait.kind,
          `${traitPath}.kind`,
          "profile trait kind",
          collector,
        );

        positive(
          trait.durability,
          `${traitPath}.durability`,
          "destructible durability",
          collector,
        );
        positive(
          trait.impactBody.mass,
          `${traitPath}.impactBody.mass`,
          "impact body mass",
          collector,
        );
        bounded(
          trait.impactBody.restitution,
          0,
          1,
          `${traitPath}.impactBody.restitution`,
          "impact body restitution",
          collector,
        );
        unitPositive(
          trait.impactBody.hardness,
          `${traitPath}.impactBody.hardness`,
          "impact body hardness",
          collector,
        );
        unitPositive(
          trait.impactBody.penetrability,
          `${traitPath}.impactBody.penetrability`,
          "impact body penetrability",
          collector,
        );
      }
    }
    return collector.toValidation();
  }

  /**
   * Admit environment image/background, intensity, exposure and shadow policy.
   *
   * A declared image requires a null flat background. Color delegates to
   * validateColor's linear RGBA and matching sRGB label contract. Intensity is
   * nonnegative, exposure positive, and rotation finite degrees.
   *
   * Supplying admitted light traits also checks the supported shadow profile,
   * retaining its original scene-light paths on refusal. It collects all
   * independent faults without changing input or requiring a renderer.
   */
  export function validateSceneEnvironment(
    props: IAutoMovieValidateSceneEnvironment.IProps,
  ): IAutoMovieValidation {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const value: IAutoMovieSceneEnvironment = props.environment;
    if (value.image !== null && value.background !== null)
      out.push(
        "type",
        "$input.background",
        "environment background must be null when an image supplies the background",
        value.background,
      );
    if (value.background !== null)
      validateColor(value.background, "$input.background", out);
    intervalRange(
      value.intensity,
      0,
      false,
      "$input.intensity",
      "intensity",
      out,
    );
    intervalRange(value.exposure, 0, true, "$input.exposure", "exposure", out);
    if (props.lights !== undefined) {
      const profile: IAutoMovieResolveShadowProfile.IResult =
        AutoMovieEngineRenderShadow.resolveAutoMovieShadowProfile({
          lights: props.lights,
          shadows: value.shadows,
        });
      if (!profile.success) out.items.push(...profile.violations);
    }
    return out.toValidation();
  }

  /**
   * Validate the screenplay refinement tree against its script's flat beats,
   * the structural gate a script with a `tree` must pass before commit.
   *
   * Checks, all `error` severity:
   *
   * - Node ids are non-empty and unique.
   * - Exactly one root (`parent: null`) exists and it is the `intent`: the tree
   *   refines one film-level thought; a rootless forest or a second root is two
   *   films in one script.
   * - Every `parent` resolves, the refinement axis is acyclic, and each child's
   *   kind may refine its parent's kind ({@link ALLOWED_PARENTS}); a beat is
   *   always a leaf.
   * - `temporal` and every `interactsWith` entry resolve to an existing node and
   *   never to the node itself.
   * - Beat-kind nodes join the flat `beats` 1:1: every beat node names a real
   *   beat id, no two nodes claim one beat, and every beat is claimed: a tree
   *   that forgets a beat silently drops authored structure.
   * - Dialogue anchors are finite and `>= 0` when non-null.
   * - Intent logline and theme are nonblank and exactly match the flat script
   *   header, so screenplay rendering cannot silently replace authored
   *   metadata.
   * - Group rationales are nonblank prose, rather than empty bracketed headings.
   *
   * The cross-edge semantics (feedback propagation up the refinement chain) are
   * consumed later; this validator only guarantees the graph is well-formed.
   */
  export function validateScriptTree(
    props: IAutoMovieValidateScriptTree.IProps,
  ): IAutoMovieValidation {
    const path: string = "$input.tree";
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const { tree, beats }: typeof props = props;

    const byId: Map<string, IAuthoredScriptNode> = new Map();
    tree.forEach((node: IAutoMovieScriptNode, i: number): void => {
      const np: string = `${path}[${i}]`;
      const existing: IAuthoredScriptNode | undefined = byId.get(node.id);
      if (existing !== undefined) {
        out.push(
          "type",
          `${np}.id`,
          `node id "${node.id}" is duplicated; first declared at ${path}[${existing.index}].id`,
          node.id,
        );
        return;
      }
      byId.set(node.id, { node, index: i });
    });

    const roots: IAuthoredScriptNode[] = tree.flatMap(
      (node: IAutoMovieScriptNode, index: number): IAuthoredScriptNode[] =>
        node.parent === null ? [{ node, index }] : [],
    );
    if (roots.length !== 1)
      out.push(
        "type",
        path,
        `the refinement tree needs exactly one root (parent: null), but found ${roots.length}`,
        roots.map((entry: IAuthoredScriptNode): string => entry.node.id),
      );
    for (const { node: root, index } of roots)
      if (root.kind !== "intent")
        out.push(
          "type",
          `${path}[${index}].kind`,
          `the root must be the "intent" the tree refines, but "${root.id}" is a "${root.kind}"`,
          root.kind,
        );

    tree.forEach((node: IAutoMovieScriptNode, i: number): void => {
      const np: string = `${path}[${i}]`;
      if (node.kind === "intent") {
        for (const field of ["logline", "theme"] as const) {
          out.nonEmpty(
            `${np}.payload.${field}`,
            node.payload[field],
            `intent ${field}`,
          );
          if (node.payload[field] !== props[field])
            out.push(
              "type",
              `${np}.payload.${field}`,
              `intent ${field} must exactly match the script's flat ${field}`,
              node.payload[field],
            );
        }
      } else if (node.kind === "group")
        out.nonEmpty(
          `${np}.payload.rationale`,
          node.payload.rationale,
          "group rationale",
        );
      if (node.parent !== null) {
        const parent: IAuthoredScriptNode | undefined = byId.get(node.parent);
        if (parent === undefined) {
          out.push(
            "type",
            `${np}.parent`,
            `parent "${node.parent}" is not a node of this tree`,
            node.parent,
          );
        } else if (node.kind === "intent") {
          out.push(
            "type",
            `${np}.parent`,
            `an "intent" is the root thought and cannot refine another node`,
            node.parent,
          );
        } else if (!ALLOWED_PARENTS[node.kind].includes(parent.node.kind)) {
          out.push(
            "type",
            `${np}.parent`,
            `a "${node.kind}" cannot refine a "${parent.node.kind}" (allowed: ${ALLOWED_PARENTS[node.kind].join(", ")})`,
            node.parent,
          );
        }
      }

      if (node.temporal !== null) {
        if (node.temporal === node.id)
          out.push(
            "type",
            `${np}.temporal`,
            "a node cannot temporally follow itself",
            node.temporal,
          );
        else if (!byId.has(node.temporal))
          out.push(
            "type",
            `${np}.temporal`,
            `temporal predecessor "${node.temporal}" is not a node of this tree`,
            node.temporal,
          );
      }
      node.interactsWith.forEach((other: string, j: number): void => {
        if (other === node.id)
          out.push(
            "type",
            `${np}.interactsWith[${j}]`,
            "a node cannot interact with itself",
            other,
          );
        else if (!byId.has(other))
          out.push(
            "type",
            `${np}.interactsWith[${j}]`,
            `interaction target "${other}" is not a node of this tree`,
            other,
          );
      });
    });

    validateRefinementCycles(byId, out, path);

    const beatIds: Set<string> = new Set(
      beats.map((beat: IAutoMovieBeat): string => beat.id),
    );
    const claimed: Map<string, number> = new Map();
    tree.forEach((node: IAutoMovieScriptNode, i: number): void => {
      if (node.kind !== "beat") return;
      const np: string = `${path}[${i}].payload`;
      if (!beatIds.has(node.payload.beat)) {
        out.push(
          "type",
          `${np}.beat`,
          `beat node "${node.id}" refines beat "${node.payload.beat}", which is not in the script's beats`,
          node.payload.beat,
        );
      } else {
        const first: number | undefined = claimed.get(node.payload.beat);
        if (first !== undefined)
          out.push(
            "type",
            `${np}.beat`,
            `beat "${node.payload.beat}" is already refined by ${path}[${first}]; each beat joins exactly one node`,
            node.payload.beat,
          );
        else claimed.set(node.payload.beat, i);
      }
      node.payload.dialogue.forEach(
        (line: (typeof node.payload.dialogue)[number], j: number): void => {
          if (line.anchor !== null && line.anchor < 0)
            out.push(
              "range",
              `${np}.dialogue[${j}].anchor`,
              `dialogue anchor must be >= 0 or null, but was ${line.anchor}`,
              line.anchor,
            );
        },
      );
    });
    beats.forEach((beat: IAutoMovieBeat, i: number): void => {
      if (!claimed.has(beat.id))
        out.push(
          "type",
          path,
          `beat "${beat.id}" ($input.beats[${i}]) has no beat node; a tree must refine every beat`,
          beat.id,
        );
    });

    return out.toValidation();
  }

  /**
   * Sample valid capsule pairs through FK and warn when segment distance is
   * less than summed radii. A nonpositive rate yields a range finding before
   * the pose sweep.
   */
  export function validateSelfIntersection(
    props: IAutoMovieValidateSelfIntersection.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const suppressed: boolean = props.physicsIntent !== undefined;
    const sampleRate: number =
      props.sampleRate === undefined ? DEFAULT_SAMPLE_RATE : props.sampleRate;
    const path: string = props.path ?? "$input";
    const skeletonBones: Set<AutoMovieHumanoidBone> = new Set(
      props.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );

    if (!admitMotionSampleRate(collector, path, sampleRate))
      return collector.toValidation();

    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(
      props.skeleton,
    );
    const reachableBones: Set<AutoMovieHumanoidBone> = AutoMovieEngineKinematics.reachableBoneNames(
      props.skeleton,
      topology,
    );

    props.pairs.forEach(
      (pair: IAutoMovieCapsuleProxyPair, pairIndex: number): void => {
        const pp: string = `${path}.pairs[${pairIndex}]`;
        const firstValid: boolean = validateCapsule(
          pair.first,
          `${pp}.first`,
          skeletonBones,
          reachableBones,
          collector,
        );
        const secondValid: boolean = validateCapsule(
          pair.second,
          `${pp}.second`,
          skeletonBones,
          reachableBones,
          collector,
        );
        if (firstValid && secondValid) {
          AutoMovieEngineMotionSampling.sampleTimes(props.motion.duration, sampleRate).forEach(
            (time: number, sampleIndex: number): void => {
              const resolved: Map<AutoMovieHumanoidBone, IAutoMovieVector3> =
                new Map(
                  AutoMovieEngineKinematics.resolvePose(
                    AutoMovieEngineMotionSampling.samplePose(props.motion, time),
                    props.skeleton,
                    props.jointAxes,
                    props.restFrames,
                    topology,
                  ).map(
                    (
                      bone: IAutoMovieResolvedBone,
                    ): [AutoMovieHumanoidBone, IAutoMovieVector3] => [
                      bone.bone,
                      bone.worldPosition,
                    ],
                  ),
                );
              const first: ISegment = resolveCapsule(
                pair.first,
                resolved,
              );
              const second: ISegment = resolveCapsule(
                pair.second,
                resolved,
              );
              const squared: number = closestSegmentDistanceSquared(
                first.from,
                first.to,
                second.from,
                second.to,
              );
              const minimum: number = pair.first.radius + pair.second.radius;
              if (squared < minimum * minimum && !suppressed) {
                const distance: number = Math.sqrt(squared);
                collector.warn(
                  "physics",
                  `${pp}.samples[${sampleIndex}].distance`,
                  `capsule centerline distance must stay >= ${roundToThousandths(minimum)}m at t=${roundToThousandths(time)}s (body parts may legitimately near-contact in close choreography; mark physicsIntent if it is deliberate)`,
                  distance,
                  minimum - distance,
                );
              }
            },
          );
        }
      },
    );

    return collector.toValidation();
  }

  /**
   * Admit shot/scene/camera references, performances, motion clips, polygon
   * body cue, practical surface track, flame cue, surface graphic track and
   * font source staged-node references, a bound flame's light clip, a feed
   * camera other than the shot's own, metadata and delivered-camera clearance
   * correspondence.
   *
   * A replay host can pass its staged skeleton resolver to check polygon cue
   * pivots and branch overlap on the same rig it will draw. Without a resolver,
   * cue checks cover staged node ids, duplicate targets and fields.
   */
  export function validateShotArtifact(
    shot: IAutoMovieShot,
    scene: IAutoMovieScene,
    motionIds: ReadonlySet<string> | null,
    skeleton?: (subject: string) => IAutoMovieSkeleton | null,
  ): IAutoMovieValidation {
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    const violations: IAutoMovieConstraintViolation[] = collector.items;
    if (shot.scene !== scene.id)
      pushViolation(
        violations,
        "type",
        "$input.scene",
        `shot scene "${shot.scene}" must match scene "${scene.id}"`,
        shot.scene,
      );
    const cameraIds: Set<string> = new Set(
      scene.cameras.map((camera: IAutoMovieCamera): string => camera.id),
    );
    if (!cameraIds.has(shot.camera))
      pushViolation(
        violations,
        "type",
        "$input.camera",
        `shot camera "${shot.camera}" must reference a scene camera`,
        shot.camera,
      );
    validateRange(
      shot.duration,
      "$input.duration",
      0,
      Infinity,
      "shot duration",
      violations,
      false,
    );

    const nodeIds: Set<string> = new Set(
      scene.nodes.map((node: { id: string }): string => node.id),
    );
    validateUniqueBy(
      shot.performances.map(
        (
          performance: IAutoMovieShotPerformance,
          index: number,
        ): { id: string; path: string } => ({
          id: performance.node,
          path: `$input.performances[${index}].node`,
        }),
      ),
      "shot performance node",
      violations,
    );
    shot.performances.forEach(
      (performance: IAutoMovieShotPerformance, i: number): void => {
        const path: string = `$input.performances[${i}]`;
        if (!nodeIds.has(performance.node))
          pushViolation(
            violations,
            "type",
            `${path}.node`,
            `performance node "${performance.node}" must reference a scene node`,
            performance.node,
          );
        validateRange(
          performance.startOffset,
          `${path}.startOffset`,
          0,
          shot.duration,
          "performance startOffset",
          violations,
        );
        if (
          performance.motion !== null &&
          motionIds !== null &&
          !motionIds.has(performance.motion)
        )
          pushViolation(
            violations,
            "type",
            `${path}.motion`,
            `performance motion "${performance.motion}" must reference a compiled motion`,
            performance.motion,
          );
      },
    );

    if (shot.cameraMotion !== null)
      validateClipArtifact(shot.cameraMotion, "$input.cameraMotion", violations);
    validateUniqueIds(
      shot.objectMotions,
      "$input.objectMotions",
      "object motion clip id",
      violations,
    );
    shot.objectMotions.forEach((clip: IAutoMovieClip, i: number): void =>
      validateClipArtifact(clip, `$input.objectMotions[${i}]`, violations),
    );
    appendLightMotionsArtifact(
      shot.lightMotions,
      "$input.lightMotions",
      stagedLightKinds(scene),
      violations,
    );

    appendPolygonBodyCuesArtifact(
      shot.polygonBodyCues,
      scene.nodes,
      shot.duration,
      collector,
      skeleton,
    );
    appendPracticalSurfacesArtifact(
      shot.practicalSurfaces,
      scene.nodes,
      shot.duration,
      violations,
    );
    // A bound flame names its binding, which the compiled shot carries as the
    // light clip of the same id.
    appendFlamesArtifact(shot.flames, scene.nodes, shot.duration, collector, {
      lights: new Set(
        (shot.lightMotions ?? []).map((clip: IAutoMovieClip): string => clip.id),
      ),
    });
    AutoMovieEngineTypography.validateFontSources(
      shot.fonts,
      "$input.fonts",
      collector,
    );
    appendSurfaceGraphicsArtifact(
      shot.surfaceGraphics,
      scene.nodes,
      shot.duration,
      collector,
      undefined,
      new Set(
        (shot.fonts ?? []).map(
          (source: IAutoMovieFontSource): string => source.id,
        ),
      ),
      { ids: cameraIds, shot: shot.camera },
    );
    appendShotMetadataArtifact(shot, "$input", cameraIds, violations);
    const deliveredCameras: Set<string> = new Set([
      shot.camera,
      ...(shot.coverage ?? []).map(
        (take: IAutoMovieShotCoverage): string => take.camera,
      ),
    ]);
    const clearanceCameras: Set<string> = new Set(
      scene.cameras
        .filter(
          (camera: IAutoMovieCamera): boolean =>
            deliveredCameras.has(camera.id) && camera.clearance !== undefined,
        )
        .map((camera: IAutoMovieCamera): string => camera.id),
    );
    if (clearanceCameras.size > 0 && shot.cameraClearance === undefined)
      pushViolation(
        violations,
        "type",
        "$input.cameraClearance",
        "every delivered camera with a physical envelope must carry one accepted clearance report",
        shot.cameraClearance,
      );
    const reportedCameras: Set<string> = new Set(
      (shot.cameraClearance ?? []).map(
        (report: IAutoMovieCameraClearanceReport): string => report.camera,
      ),
    );
    for (const camera of clearanceCameras)
      if (!reportedCameras.has(camera))
        pushViolation(
          violations,
          "type",
          "$input.cameraClearance",
          `delivered camera "${camera}" declares a physical envelope but has no accepted clearance report`,
          shot.cameraClearance,
        );
    for (const camera of reportedCameras)
      if (!clearanceCameras.has(camera))
        pushViolation(
          violations,
          "type",
          "$input.cameraClearance",
          `clearance report camera "${camera}" must be a delivered camera that declares a physical envelope`,
          camera,
        );

    return toValidation(violations);
  }

  /**
   * Admit unique surface ids and resolving walkable ids, XZ footprint rings
   * with strictly interior disjoint holes, one ground rule and optional opaque
   * color.
   */
  export function validateSpace(
    props: IAutoMovieValidateSpace.IProps,
  ): IAutoMovieValidation {
    const path: string = "$input";
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const { space }: { space: IAutoMovieSpace } = props;

    const ids: Set<string> = new Set<string>();
    space.surfaces.forEach((surface: IAutoMovieSurface, i: number): void => {
      const sp: string = `${path}.surfaces[${i}]`;
      if (ids.has(surface.id))
        collector.push(
          "type",
          `${sp}.id`,
          `surface id "${surface.id}" must be unique within the space`,
          surface.id,
        );
      ids.add(surface.id);
      validateSurface(surface, sp, collector);
    });

    const walked: Set<string> = new Set<string>();
    space.walkable.forEach((id: string, i: number): void => {
      const wp: string = `${path}.walkable[${i}]`;
      if (!ids.has(id))
        collector.push(
          "type",
          wp,
          `walkable id "${id}" does not resolve to any surface of this space`,
          id,
        );
      if (walked.has(id))
        collector.push("type", wp, `walkable id "${id}" is duplicated`, id);
      walked.add(id);
    });

    return collector.toValidation();
  }

  /**
   * Record unsupported numeric values in a surface height rule.
   *
   * Constant and plane coefficients must be finite. A heightfield uses finite
   * origins, positive finite spacings and at least two knots per axis. Counts
   * must be safe integers. Each axis must advance through distinct finite
   * coordinates, and the row-major sample array must be dense and finite.
   *
   * @param rule The height rule with its world-space lengths in metres.
   * @param path Prefix of the fields reported as range violations.
   * @param collector Recipient of the violations.
   */
  export function validateSurfaceHeightRule(
    rule: IAutoMovieHeightRule,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    if (rule.kind === "constant" || rule.kind === "plane") return;

    const xSpacing: boolean = positiveSpacing(
      rule.spacingX,
      `${path}.spacingX`,
      collector,
    );
    const zSpacing: boolean = positiveSpacing(
      rule.spacingZ,
      `${path}.spacingZ`,
      collector,
    );
    const columns: boolean = dimension(
      rule.columns,
      `${path}.columns`,
      collector,
    );
    const rows: boolean = dimension(rule.rows, `${path}.rows`, collector);
    if (!columns || !rows) return;

    const count: number = rule.columns * rule.rows;
    if (rule.samples.length !== count) {
      collector.push(
        "range",
        `${path}.samples`,
        `a heightfield of ${rule.columns} by ${rule.rows} needs exactly ${count} row-major samples, but had ${rule.samples.length}`,
        rule.samples.length,
      );
      return;
    }

    if (xSpacing)
      representableAxis(
        rule.originX,
        rule.spacingX,
        rule.columns,
        `${path}.spacingX`,
        collector,
      );
    if (zSpacing)
      representableAxis(
        rule.originZ,
        rule.spacingZ,
        rule.rows,
        `${path}.spacingZ`,
        collector,
      );
  }

  /**
   * Cross-check every sampled material, environment and surface-graphic image
   * with manifest registration, production consumer authorization, media/edge
   * facts and consistent color intent. A binding or surface image that names an
   * image its model carries skips the ledger, which holds project files only,
   * and joins the colour-intent check under that model; a surface image that
   * resolves nowhere is refused as unregistered.
   */
  export function validateTextureAssets(
    props: IAutoMovieTextureClosureInput,
  ): IAutoMovieValidation {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const records: Map<string, IAutoMovieAssetProvenance> = new Map(
      props.assets.map(
        (
          asset: IAutoMovieAssetProvenance,
        ): [string, IAutoMovieAssetProvenance] => [asset.path, asset],
      ),
    );

    // What the compiled production actually samples, per consumer.
    const declared: Map<string, Set<string>> = new Map<string, Set<string>>();
    function claim(kind: string, id: string, asset: string): void {
      const key: string = `${kind}\0${id}`;
      const existing: Set<string> | undefined = declared.get(key);
      if (existing === undefined) declared.set(key, new Set([asset]));
      else existing.add(asset);
    }

    const intents: Map<string, Map<string, string>> = new Map<
      string,
      Map<string, string>
    >();
    // Keyed by the subject the diagnostic names: a project asset, or one model's
    // carried image, whose id is scoped to that model.
    function intend(subject: string, path: string, intent: string): void {
      const seen: Map<string, string> =
        intents.get(subject) ?? new Map<string, string>();
      seen.set(path, intent);
      intents.set(subject, seen);
    }
    props.models.forEach((model: IAutoMovieModel, modelIndex: number): void => {
      const carried: Set<string> = new Set(
        (model.images ?? []).map((image: IAutoMovieImage): string => image.id),
      );
      model.materials.forEach(
        (material: IAutoMovieMaterial, materialIndex: number): void => {
          const path: string = `$input.models[${modelIndex}].materials[${materialIndex}]`;
          for (const slot of materialTextureSlots(material)) {
            const asset: string = slot.reference.asset;
            const intent: string = slot.reference.colorSpace;
            // A carried image is resolved before project assets and has no
            // ledger row; its bytes still take one decoding.
            if (carried.has(asset)) {
              intend(
                `image "${asset}" of model "${model.id}"`,
                `${path}${slot.path}`,
                intent,
              );
              continue;
            }
            claim("material-texture", model.id, asset);
            intend(`texture asset "${asset}"`, `${path}${slot.path}`, intent);
            checkAsset({
              asset,
              path: `${path}${slot.path}`,
              consumer: { kind: "material-texture", id: model.id },
              media: MATERIAL_MEDIA,
              out,
              input: props,
              records,
            });
          }
        },
      );
    });

    props.scenes.forEach(
      (scene: IAutoMovieSceneEnvironmentUse, sceneIndex: number): void => {
        const image: string | null = scene.environment?.image ?? null;
        if (image === null) return;
        const path: string = `$input.scenes[${sceneIndex}].environment.image`;
        claim("scene-environment", scene.shot, image);
        checkAsset({
          asset: image,
          path,
          consumer: { kind: "scene-environment", id: scene.shot },
          media: ENVIRONMENT_MEDIA,
          out,
          input: props,
          records,
        });
        // An environment image declares no intent of its own, so the media its own
        // bytes prove decides one, and that intent joins the same contradiction
        // rule the material slots answer to. Bytes that read as no image at all are
        // already reported above; inventing a decoding for them would only add a
        // second complaint about the same file.
        const facts: IAutoMovieTextureImageFacts | undefined = props.facts(image);
        if (facts !== undefined)
          intend(`texture asset "${image}"`, path, environmentIntent(facts));
      },
    );

    // A surface graphic's image is a colour picture: a carried image of the
    // prop's model needs no ledger row, and any other id is a project file.
    const carriedBy: Map<string, Set<string>> = new Map(
      props.models.map((model: IAutoMovieModel): [string, Set<string>] => [
        model.id,
        new Set(
          (model.images ?? []).map((image: IAutoMovieImage): string => image.id),
        ),
      ]),
    );
    (props.surfaceImages ?? []).forEach(
      (use: IAutoMovieSurfaceGraphicImageUse, useIndex: number): void => {
        const path: string = `$input.surfaceImages[${useIndex}].asset`;
        if (carriedBy.get(use.model)?.has(use.asset) === true) {
          intend(`image "${use.asset}" of model "${use.model}"`, path, "srgb");
          return;
        }
        claim("surface-graphic", use.shot, use.asset);
        intend(`texture asset "${use.asset}"`, path, "srgb");
        checkAsset({
          asset: use.asset,
          path,
          consumer: { kind: "surface-graphic", id: use.shot },
          media: MATERIAL_MEDIA,
          out,
          input: props,
          records,
        });
      },
    );

    // The same bytes cannot be both a colour and a measurement.
    for (const [subject, slots] of intents) {
      const distinct: Set<string> = new Set(slots.values());
      if (distinct.size < 2) continue;
      for (const [path, intent] of slots)
        out.push(
          "type",
          path,
          `${subject} is bound with contradictory color-space intent (${[...distinct].sort(AutoMovieEngineText.compareCodeUnits).join(" and ")}); register one image per decoding`,
          intent,
        );
    }

    // A ledger entry for a consumer that no longer samples it.
    props.assets.forEach(
      (asset: IAutoMovieAssetProvenance, assetIndex: number): void => {
        asset.uses.forEach((use: IAutoMovieAssetUse, useIndex: number): void => {
          if (use.production !== props.production) return;
          if (
            use.consumer.kind !== "material-texture" &&
            use.consumer.kind !== "scene-environment" &&
            use.consumer.kind !== "surface-graphic"
          )
            return;
          const key: string = `${use.consumer.kind}\0${use.consumer.id}`;
          if (declared.get(key)?.has(asset.path) === true) return;
          out.push(
            "type",
            `$input.assets[${assetIndex}].uses[${useIndex}]`,
            `asset "${asset.path}" is authorized as a ${use.consumer.kind} of "${use.consumer.id}", which no longer binds it; drop the stale use`,
            use.consumer,
          );
        });
      },
    );

    return out.toValidation();
  }

  /**
   * Classify delivery framing and the available occlusion evidence.
   *
   * An excluded projection has no occlusion grade. Pixel measurements use
   * nonnegative safe integer counts, with visible at most isolated. Zero
   * isolated pixels reports an absent target footprint. A finite limit in [0,
   * 1] grades the measured ratio. Valid sparse ray counts supply evidence when
   * pixel counts are unavailable or invalid.
   *
   * @param input Framing result, optional counts and optional occlusion limit.
   * @returns The framing and status of the strongest available observation.
   */
  export function classifyAutoMovieCameraInspection(
    input: IAutoMovieCameraInspection,
  ): IAutoMovieCameraInspection.IResult {
    const { framing, pixels, witnesses, maxOcclusionRatio } = input;
    if (
      framing === "outside" ||
      framing === "before-near" ||
      framing === "past-far"
    )
      return { framing, occlusion: { status: "not-applicable" } };

    if (
      pixels !== undefined &&
      pixels.visible >= 0 &&
      pixels.visible <= pixels.isolated
    ) {
      if (pixels.isolated === 0)
        return { framing, occlusion: { status: "no-target-pixels" } };
      const ratio: number = (pixels.isolated - pixels.visible) / pixels.isolated;
      const status: "measured" | "within-limit" | "above-limit" =
        maxOcclusionRatio === undefined ||
        maxOcclusionRatio < 0 ||
        maxOcclusionRatio > 1
          ? "measured"
          : ratio > maxOcclusionRatio
            ? "above-limit"
            : "within-limit";
      return { framing, occlusion: { status, pixels, ratio } };
    }

    return {
      framing,
      occlusion:
        witnesses !== undefined &&
        witnesses.blocked >= 0 &&
        witnesses.clear >= 0 &&
        (witnesses.blocked > 0 || witnesses.clear > 0)
          ? { status: "witnesses", samples: witnesses }
          : { status: "unmeasured" },
    };
  }

  /** Accumulate ordered keyframe-clock, finite-value and stride faults. */
  export function clipTrackShapeFaults(
    track: IAutoMovieClipTrackShapeFaults.ITrack,
    duration: number,
  ): IAutoMovieClipShapeFault[] {
    const faults: IAutoMovieClipShapeFault[] = [];
    const { times, values, interpolation, channel }: typeof track = track;

    if (times.length === 0)
      faults.push({
        kind: "type",
        field: "times",
        message: "must have keyframes to sample",
        value: times,
      });
    if (values.length === 0)
      faults.push({
        kind: "type",
        field: "values",
        message: "values must not be empty",
        value: values,
      });

    // The clock, per keyframe. The sampler checks only the FIRST time's sign and
    // the LAST time against the duration, which is equivalent once the times are
    // strictly increasing; checking every entry says which one is wrong when they
    // are not, and refuses nothing an increasing list would have passed.
    const bounded: number | null = duration > 0 ? duration : null;
    const timeCount: number = times.length;
    for (let i: number = 0; i < timeCount; ++i) {
      const time: number = times[i]!;
      if (time < 0)
        faults.push({
          kind: "temporal",
          field: `times[${i}]`,
          message: `keyframe times must be non-negative, but times[${i}] was ${time}`,
          value: time,
        });
      else if (bounded !== null && time > bounded)
        faults.push({
          kind: "temporal",
          field: `times[${i}]`,
          message: `keyframe times must be within clip duration ${bounded}, but times[${i}] was ${time}`,
          value: time,
        });
    }

    let previous: number | null = null;
    for (let i: number = 0; i < timeCount; ++i) {
      const time: number = times[i]!;
      if (previous !== null && time <= previous)
        faults.push({
          kind: "temporal",
          field: `times[${i}]`,
          message: `keyframe times must be strictly increasing; ${time} is not greater than ${previous}`,
          value: time,
        });
      previous = time;
    }

    // The stride the sampler slices each keyframe's value by. Everything below it
    // is arithmetic on that stride, so a stride that is not a whole number ends
    // the analysis: the widths it would imply are meaningless.
    if (times.length === 0 || values.length === 0) return faults;
    const cubic: boolean = interpolation === "cubicspline";
    const expected: number | undefined = channelValueWidth(channel);
    // What ONE keyframe occupies on this channel: its width, tripled for
    // `cubicspline`, which stores in-tangent / value / out-tangent per keyframe.
    // `undefined` for a `weights` channel, whose width is the model's morph
    // target count and therefore not the track's to state.
    function perKeyframe(channelWidth: number): number {
      return cubic ? channelWidth * 3 : channelWidth;
    }
    // Every number this fault judges rides the message (#1362): the width
    // belongs HERE rather than one check later, because the width arithmetic
    // below is meaningless on a fractional stride, so continuing would report a
    // computed width that is not a real one.
    if (values.length % times.length !== 0) {
      faults.push({
        kind: "type",
        field: "values",
        message:
          `values length must divide evenly by keyframe count ${times.length}, but ${values.length} does not` +
          (expected === undefined
            ? ""
            : `; this channel carries ${perKeyframe(expected)} per keyframe, so values must hold ${perKeyframe(expected) * times.length}`),
        // The LENGTH, not the array: a dense track echoed hundreds of floats back
        // into the client's context to say nothing the message did not.
        value: values.length,
      });
      return faults;
    }
    const stride: number = values.length / times.length;
    if (cubic && stride % 3 !== 0) {
      faults.push({
        kind: "type",
        field: "values",
        message: `cubicspline stride must be divisible by 3, but ${values.length} values / ${times.length} times gives ${stride}`,
        value: values.length,
      });
      return faults;
    }
    const width: number = cubic ? stride / 3 : stride;
    if (expected !== undefined && width !== expected)
      faults.push({
        kind: "type",
        field: "values",
        message: `value width must be ${expected}, but was ${width}; ${values.length} values / ${times.length} times must be ${perKeyframe(expected) * times.length}`,
        value: values.length,
      });
    return faults;
  }

  /**
   * Split an extension name on underscores and recognize
   * material/materials/texture/textures segments case-insensitively.
   */
  export function isAutoMovieMaterialExtension(name: string): boolean {
    return name
      .split("_")
      .some((segment: string): boolean =>
        MATERIAL_SEGMENTS.has(segment.toLowerCase()),
      );
  }

  /**
   * Enumerate present baseColor, metalRough, normal, detailNormal, occlusion,
   * emissive and thickness bindings, the anisotropy direction binding, then
   * overlay color/normal bindings, carrying exact suffixes and decoding
   * intent.
   */
  export function materialTextureSlots(
    material: IAutoMovieMaterial,
  ): IAutoMovieMaterialTextureSlotsMaterialTextureSlot[] {
    const slots: IAutoMovieMaterialTextureSlotsMaterialTextureSlot[] = [];
    // The one place a bare id meets its slot, so the one place it is normalized.
    function add(
      path: string,
      binding: AutoMovieTextureBinding | null | undefined,
      colorSpace: "srgb" | "linear",
    ): void {
      if (binding !== null && binding !== undefined)
        slots.push({
          path,
          reference: AutoMovieEngineRenderTexture.normalizeBinding(binding, colorSpace),
          colorSpace,
        });
    }
    for (const slot of OWN_SLOTS)
      add(`.${slot.field}`, material[slot.field], slot.colorSpace);
    if (material.anisotropy !== undefined)
      add(".anisotropy.texture", material.anisotropy.texture, "linear");
    material.overlays?.forEach(
      (overlay: IAutoMovieMaterialOverlay, index: number): void => {
        add(
          `.overlays[${index}].baseColorTexture`,
          overlay.baseColorTexture,
          "srgb",
        );
        add(`.overlays[${index}].normalTexture`, overlay.normalTexture, "linear");
      },
    );
    return slots;
  }

  /**
   * Probe PNG, JPEG, WebP and Radiance dimension headers in order, returning
   * media/edge facts or null.
   */
  export function readAutoMovieImageFacts(
    bytes: Uint8Array | null | undefined,
  ): IAutoMovieTextureImageFacts | null {
    if (bytes === null || bytes === undefined) return null;
    return readPng(bytes) ?? readJpeg(bytes) ?? readWebp(bytes) ?? readHdr(bytes);
  }
}

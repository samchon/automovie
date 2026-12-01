import {
  AutoMovieHumanoidBone,
  AutoMovieTextureBinding,
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieCapsuleProxy,
  IAutoMovieClip,
  IAutoMovieCompiledShotSource,
  IAutoMovieDiagnostic,
  IAutoMovieImage,
  IAutoMovieJointConstraint,
  IAutoMovieMaterial,
  IAutoMovieMaterialOverlay,
  IAutoMovieSkeleton,
  IAutoMovieValidation,
  IAutoMovieMeshSkin,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMorphTargetDriver,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieModel,
  IAutoMovieModelPart,
  AutoMovieTextureCoordinateSource,
  IAutoMovieTextureReference,
  IAutoMovieVector3,
  IAutoMovieInteractionEvent,
  IAutoMovieBone,
  IAutoMovieShotParticipant,
  IAutoMovieFormationMotion,
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationLod,
  IAutoMovieGait,
  IAutoMovieFormationLayout,
  IAutoMovieSpace,
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationDesign,
  IAutoMovieCompiledFormationHero,
  IAutoMovieShotEffectCue,
  IAutoMovieCompiledEffect,
  IAutoMovieShotEventContract,
  IAutoMovieBeatEndState,
  IAutoMovieMotion,
  IAutoMovieAngleRange,
  IAutoMovieFlexedAbduction,
  IAutoMovieKeyframe,
  IAutoMovieJointPose,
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
  IAutoMovieChannel,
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
  IAutoMovieLookAt,
  IAutoMovieMaterialTextureSlotsMaterialTextureSlot,
  IAutoMovieMaterialWear,
  IAutoMovieMesh,
  IAutoMovieMeshTopologyValidationProps,
  IAutoMoviePlacedContact,
  IAutoMoviePlacedContinuity,
  IAutoMoviePose,
  IAutoMoviePrimitiveShape,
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
  IAutoMovieValidateFormationGround,
  IAutoMovieValidateFormationOverlap,
  IAutoMovieValidateFormationSlotMotions,
  IAutoMovieValidateGroundContact,
  IAutoMovieValidateMaterialLobes,
  IAutoMovieValidateMaterialProcedural,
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
  IAutoMovieCollisionActor,
  IAutoMovieResolvedBone,
  IAutoMovieHullEdge,
  IAutoMoviePlacedContactSupportProps,
  IAutoMoviePlacedContactGripProps,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMoviePlacedContinuityStepProps,
  IAutoMovieContactReceipt,
  IAutoMovieSubjectBox,
  IAutoMovieSampledFormationMotion,
  IAutoMovieFormationSlotPlacement,
  IAutoMovieFormationPlacement,
  IAutoMovieModelColumn,
  IAutoMovieFormationGrounding,
  IAutoMovieTrack,
  IAutoMovieContinuityTolerances,
  IAutoMovieResolveBeatProps,
  IAutoMovieFootContactWindow,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieViolationAppendSurfaceItemsSink,
  IAutoMovieProceduralSurface,
  IAutoMovieSceneEnvironment,
  IAutoMovieResolveShadowProfile,
  IAutoMovieCapsuleProxyPair,
  IAutoMovieCamera,
  IAutoMovieShotPerformance,
  IAutoMovieFontSource,
  IAutoMovieShotCoverage,
  IAutoMovieCameraClearanceReport,
  IAutoMovieLight,
  IAutoMovieFootprintRing,
  IAutoMovieSceneEnvironmentUse,
  IAutoMovieSurfaceGraphicImageUse,
  AutoMovieTextureMediaType,
} from "@automovie/interface";

import { appendMeshTopology } from "./internal/appendMeshTopology";
import { AutoMovieEngineExpressionPresets } from "./AutoMovieEngineExpressionPresets";
import { AutoMovieEngineArkitChannels } from "./AutoMovieEngineArkitChannels";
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
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineBeat } from "../film/AutoMovieEngineBeat";
import { AutoMovieEngineFraming } from "../film/AutoMovieEngineFraming";
import { physicalShapeBoundsImplementation } from "../physics/internal/physicalShapeBoundsImplementation";
import { validateJointAxesBasis } from "../kinematics/internal/validateJointAxesBasis";
import { validateTextureReference } from "./internal/validateTextureReference";
import { engineDiagnostic } from "./internal/engineDiagnostic";
import { AutoMovieEngineModel } from "../model/AutoMovieEngineModel";
import { AutoMovieEngineAffordanceArticulation } from "./AutoMovieEngineAffordanceArticulation";
import { AutoMovieEnginePopulationFormation } from "../populationRuntime/AutoMovieEnginePopulationFormation";
import { heightAt } from "../space/internal/heightAt";
import { modelColumns } from "./internal/modelColumns";
import { interpolateAffordanceTravel } from "./internal/interpolateAffordanceTravel";
import { admitMotionSampleRate } from "./internal/admitMotionSampleRate";
import { AutoMovieEngineKinematics } from "../kinematics";
import { linearColorToSrgbHex } from "../math/internal/linearColorToSrgbHex";
import { readContinuityTolerances } from "./internal/readContinuityTolerances";
import { compareContinuityBoundary } from "./internal/compareContinuityBoundary";
import { validateExpression } from "./internal/validateExpression";
import { swingConeAngle } from "../rom/internal/swingConeAngle";
import { getConstraint } from "../rom/internal/getConstraint";
import { AutoMovieEngineMaxTextureEdge } from "./AutoMovieEngineMaxTextureEdge";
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
import { AutoMovieEnginePlanarGeometry } from "../architecture/AutoMovieEnginePlanarGeometry";
import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEngineAir } from "../physics/AutoMovieEngineAir";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";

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
          const span: IValidateTextureScaleSpan | null = surfaceSpan(part);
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
    const internalGroups: Map<string, IAutoMovieSceneCollision.IGroup> = new Map();
    const groups: IGroup[] = prepareGroups(
      props.parts,
      props.refinement === "region",
      unboundedParts,
      proxyParts,
      internalGroups,
    );
    const findings: IAutoMovieSceneCollision.IFinding[] = [];
    const unavailablePairs: IMeasureSceneCollisionUnavailablePair[] = [];
    const compared: IMeasureSceneCollisionCompared = {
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
    function visitParts(left: IMeasureSceneCollisionRegion, right: IMeasureSceneCollisionRegion): void {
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
          const pair: IMeasureSceneCollisionPair = {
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
    function visitGroupPair(left: IGroup, right: IGroup): void {
      if (left.regions === null || right.regions === null) {
        visitParts(left, right);
        return;
      }
      const leftRegions: IMeasureSceneCollisionRegion[] = (left.regions ??= regionsOf(left.parts));
      const rightRegions: IMeasureSceneCollisionRegion[] = (right.regions ??= regionsOf(right.parts));
      for (const a of leftRegions)
        for (const b of rightRegions) {
          if (!spend("regions")) return;
          if (AutoMovieEngineGeometry.subjectBoxesOverlap(a.bounds, b.bounds)) visitParts(a, b);
          if (budgetExhausted) return;
        }
    }

    for (const [index, left] of groups.entries()) {
      for (let other: number = index + 1; other < groups.length; ++other) {
        const right: IGroup = groups[other]!;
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
        (a: IAutoMovieSceneCollision.IGroup, b: IAutoMovieSceneCollision.IGroup): number =>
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

    const cells: ICell[] = [
      {
        start: sample(first, second, 0),
        end: sample(first, second, 1),
      },
    ];
    let compared: number = 0;
    for (let index: number = 0; index < cells.length; ++index) {
      if (compared === props.maxIntervals)
        return { success: false, reason: "budget", compared };

      const cell: ICell = cells[index]!;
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

      const middle: ISample = sample(first, second, fraction);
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
   * Check bounded formation cues against participating compiled formations,
   * runtime gait repertoire, state, layout and nonoverlapping intervals.
   */
  export function validateAutoMovieFormationMotions(
    contract: IAutoMovieShotContract,
    value: IAutoMovieCompiledShotSource,
  ): IAutoMovieDiagnostic[] {
    const diagnostics: IAutoMovieDiagnostic[] = [];
    function fail(field: string, expectation: string): void {
      diagnostics.push(engineDiagnostic(contract.id, field, expectation));
    }
    if (value.formationMotions.length > 256)
      fail(
        "formationMotions",
        "must contain at most 256 compact cues rather than per-member curves",
      );
    const ids: Set<string> = new Set<string>();
    const participating: Set<string> = new Set(
      contract.participants.flatMap(
        (participant: IAutoMovieShotParticipant): string[] =>
          participant.kind === "formation" ? [participant.id] : [],
      ),
    );
    const priorByFormation: Map<string, IAutoMovieFormationMotion> = new Map<
      string,
      IAutoMovieCompiledShotSource["formationMotions"][number]
    >();
    // What each unit's own tier figures can perform, read through the engine's
    // answer rather than a second one, so a cue this compile accepts is one the
    // viewer's bake accepts too. A unit whose figures declare nothing is a crowd
    // of props and has no repertoire to disagree with, exactly as the bake reads
    // it.
    const runtimeById: Map<string, IAutoMovieModel> = new Map(
      value.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
        model.id,
        model,
      ]),
    );
    const repertoire: Map<string, Set<string>> = new Map(
      value.formations.map(
        (formation: IAutoMovieCompiledFormation): [string, Set<string>] => [
          formation.id,
          new Set(
            formation.lod.flatMap(
              (tier: IAutoMovieCompiledFormationLod): string[] => {
                const model: IAutoMovieModel | undefined = runtimeById.get(
                  tier.runtimeModel,
                );
                return model === undefined
                  ? []
                  : AutoMovieEngineModel.gaits(model).map(
                      (gait: IAutoMovieGait): string => gait.name,
                    );
              },
            ),
          ),
        ],
      ),
    );
    for (const cue of [...value.formationMotions].sort(
      (
        left: IAutoMovieFormationMotion,
        right: IAutoMovieFormationMotion,
      ): number =>
        AutoMovieEngineText.compareCodeUnits(left.formation, right.formation) ||
        left.start - right.start ||
        AutoMovieEngineText.compareCodeUnits(left.id, right.id),
    )) {
      if (ids.has(cue.id))
        fail(
          `formationMotion:${cue.id || "(blank)"}`,
          "must have one id unique inside the shot",
        );
      ids.add(cue.id);
      if (
        participating.has(cue.formation) === false ||
        value.formations.some(
          (formation: IAutoMovieCompiledFormation): boolean =>
            formation.id === cue.formation,
        ) === false
      )
        fail(
          `formationMotion:${cue.id}.formation`,
          `must reference participating compiled formation "${cue.formation}"`,
        );
      // The arrangement a cue re-forms into has to be one this unit can stand
      // in. A lattice narrower than the unit is a member with no place, and a
      // lattice of zero files is a division by zero inside the placement itself
      // -- neither is a picture, and both are the author's to correct here
      // rather than the renderer's to discover.
      const target: IAutoMovieFormationLayout | undefined = cue.layout;
      const unit: IAutoMovieCompiledFormation | undefined = value.formations.find(
        (formation: IAutoMovieCompiledFormation): boolean =>
          formation.id === cue.formation,
      );
      if (target !== undefined && unit !== undefined) {
        const lattice: IValidateFormationMotionsLattice | null =
          target.kind === "line" || target.kind === "column"
            ? { ranks: target.ranks, files: target.files }
            : null;
        if (
          lattice !== null &&
          (lattice.ranks < 1 ||
            lattice.files < 1 ||
            lattice.ranks * lattice.files < unit.count)
        )
          fail(
            `formationMotion:${cue.id}.layout`,
            `must seat all ${unit.count} members in whole ranks and files rather than ${lattice.ranks} x ${lattice.files}`,
          );
      }
      const declared: Set<string> | undefined = repertoire.get(cue.formation);
      if (
        cue.gait !== undefined &&
        declared !== undefined &&
        declared.size !== 0 &&
        declared.has(cue.gait) === false
      )
        fail(
          `formationMotion:${cue.id}.gait`,
          `must name one of the gaits this unit's figures declare (${[...declared]
            .sort(AutoMovieEngineText.compareCodeUnits)
            .join(", ")}) rather than "${cue.gait}"`,
        );
      if (
        cue.start < 0 ||
        cue.end <= cue.start ||
        cue.end > contract.durationSeconds
      )
        fail(
          `formationMotion:${cue.id}.time`,
          `must be one positive interval inside 0..${contract.durationSeconds}s`,
        );
      for (const [name, state] of [
        ["from", cue.from],
        ["to", cue.to],
      ] as const) {
        if (
          [state.translation.x, state.translation.y, state.translation.z].some(
            (number: number): boolean => Math.abs(number) > 1_000_000_000,
          ) ||
          Math.abs(state.facingOffsetDeg) > 360_000
        )
          fail(
            `formationMotion:${cue.id}.${name}`,
            "must keep translation inside +/-1000000000m and facing inside +/-360000 degrees",
          );
        if (
          [state.spacingScale.lateral, state.spacingScale.depth].some(
            (number: number): boolean => number < 0.25 || number > 4,
          )
        )
          fail(
            `formationMotion:${cue.id}.${name}.spacingScale`,
            "must stay inside the bounded 0.25..4 envelope",
          );
      }
      const prior: IAutoMovieFormationMotion | undefined = priorByFormation.get(
        cue.formation,
      );
      if (prior !== undefined && cue.start < prior.end)
        fail(
          `formationMotion:${cue.id}.start`,
          `must not overlap prior cue "${prior.id}" ending at ${prior.end}s`,
        );
      priorByFormation.set(cue.formation, cue);
    }
    return diagnostics;
  }

  /**
   * Admit a model's articulation references: every `parts` id names a part of
   * the model, sits on an articulation kind and is claimed once; every `rides`
   * and every `follows` chain is independently acyclic; and each coupling names
   * another articulation, gives one finite ratio or a table spanning its
   * leader's range, stays within its follower's range, and is one-to-one when
   * marked reversible.
   *
   * @param affordances The model's affordances, in authored order.
   * @param parts The model's part ids.
   * @param path The caller-relative path of the affordance list, such as
   *   `$input.affordances`.
   * @param collector The caller's collector; each fault is appended at the
   *   offending field.
   */
  export function validateAffordanceArticulation(
    affordances: readonly IAutoMovieAffordance[],
    parts: ReadonlySet<string>,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const byId: Map<string, IAutoMovieAffordance> = new Map();
    for (const affordance of affordances)
      if (!byId.has(affordance.id)) byId.set(affordance.id, affordance);
    const claimed: Map<string, string> = new Map();

    affordances.forEach((affordance: IAutoMovieAffordance, i: number): void => {
      const ap: string = `${path}[${i}]`;
      if (
        affordance.materialPart !== undefined &&
        !parts.has(affordance.materialPart)
      )
        collector.push(
          "type",
          `${ap}.materialPart`,
          `part id "${affordance.materialPart}" does not resolve to any of the model's parts`,
          affordance.materialPart,
        );

      // Parts move only with a kind that travels, exist in the model and ride one articulation.
      if (affordance.parts !== undefined) {
        if (!AutoMovieEngineAffordanceArticulation.KINDS.has(affordance.kind) && affordance.parts.length > 0)
          collector.push(
            "type",
            `${ap}.parts`,
            `a "${affordance.kind}" affordance does not travel and must not bind parts`,
            affordance.parts,
          );
        affordance.parts.forEach((part: string, k: number): void => {
          if (!parts.has(part))
            collector.push(
              "type",
              `${ap}.parts[${k}]`,
              `part id "${part}" does not resolve to any of the model's parts`,
              part,
            );
          const owner: string | undefined = claimed.get(part);
          if (owner !== undefined)
            collector.push(
              "type",
              `${ap}.parts[${k}]`,
              `part id "${part}" is already bound to the articulation "${owner}"`,
              part,
            );
          else claimed.set(part, affordance.id);
        });
      }

      if (affordance.follows !== undefined)
        admitFollows(affordance, byId, `${ap}.follows`, collector);

      // A carrier is another affordance that travels, reached without a cycle.
      if (affordance.rides === undefined) return;
      const carrier: IAutoMovieAffordance | undefined = byId.get(
        affordance.rides,
      );
      if (carrier === undefined || affordance.rides === affordance.id) {
        collector.push(
          "type",
          `${ap}.rides`,
          `rides "${affordance.rides}" does not resolve to another affordance of the model`,
          affordance.rides,
        );
        return;
      }
      if (!AutoMovieEngineAffordanceArticulation.KINDS.has(carrier.kind)) {
        collector.push(
          "type",
          `${ap}.rides`,
          `rides "${affordance.rides}" names a "${carrier.kind}" affordance, which does not travel`,
          affordance.rides,
        );
        return;
      }
      const seen: Set<string> = new Set([affordance.id]);
      let at: IAutoMovieAffordance | undefined = carrier;
      while (at !== undefined) {
        if (seen.has(at.id)) {
          collector.push(
            "type",
            `${ap}.rides`,
            at.id === affordance.id
              ? `the rides chain from "${affordance.id}" returns to itself`
              : `the rides chain from "${affordance.id}" never ends: it circles through "${at.id}"`,
            affordance.rides,
          );
          return;
        }
        seen.add(at.id);
        at = at.rides === undefined ? undefined : byId.get(at.rides);
      }
    });
  }

  /**
   * Sample actual placed members against authored space coverage and height,
   * reporting the first void or sink per formation.
   */
  export function validateAutoMovieFormationGround(
    contract: Pick<IAutoMovieShotContract, "id">,
    value: IAutoMovieValidateFormationGround.IValue,
  ): IAutoMovieDiagnostic[] {
    const space: IAutoMovieSpace | null | undefined = value.scene.space;
    if (space === undefined || space === null) return [];
    const cues: readonly IAutoMovieFormationMotion[] =
      value.formationMotions ?? [];
    const slotCues: readonly IAutoMovieFormationSlotMotion[] =
      value.formationSlotMotions ?? [];
    const diagnostics: IAutoMovieDiagnostic[] = [];
    for (const formation of value.formations) {
      const own: IAutoMovieFormationMotion[] = cues.filter(
        (cue: IAutoMovieFormationMotion): boolean =>
          cue.formation === formation.id,
      );
      const ownSlots: IAutoMovieFormationSlotMotion[] = slotCues.filter(
        (cue: IAutoMovieFormationSlotMotion): boolean =>
          cue.formation === formation.id,
      );
      // The outermost members, carried as points through the same transform the
      // runtime places them with, plus every member a cue singles out. The
      // outermost set is keyed by slot so a member that is both is measured once,
      // and measured with its own cue rather than without it.
      const members: Map<number, IFormationGroundMember> = new Map(
        formationGroundMembers(formation).map(
          (member: IFormationGroundMember): [number, IFormationGroundMember] => [
            member.slot,
            member,
          ],
        ),
      );
      for (const cue of ownSlots)
        for (const slot of cue.slots) {
          if (members.has(slot) || slot < 0 || slot >= formation.count) continue;
          members.set(slot, {
            slot,
            point: AutoMovieEnginePopulationFormation.formationSlotPosition(formation, slot),
          });
        }
      // How far out the furthest measured member sits, which is what turns an
      // angle a cue sweeps into the metres that member travels.
      const radius: number = Math.max(
        0,
        ...[...members.values()].map((member: IFormationGroundMember): number =>
          Math.hypot(
            member.point.x - formation.anchor.x,
            member.point.z - formation.anchor.z,
          ),
        ),
      );
      const times: number[] = [
        ...new Set([
          ...own.flatMap((cue: IAutoMovieFormationMotion): number[] =>
            formationGroundSampleTimes(
              cue,
              radius,
              // How far the furthest member this gate measures travels between
              // the two arrangements. Read off the members it walks rather than
              // bounded by the layouts' radii, so the sampling density is the
              // density of what is actually being asked.
              cue.layout === undefined
                ? 0
                : Math.max(
                    0,
                    ...[...members.values()].map(
                      (member: IFormationGroundMember): number => {
                        const target: IAutoMovieVector3 = AutoMovieEnginePopulationFormation.formationSlotPosition(
                          formation,
                          member.slot,
                          { layout: cue.layout!, progress: 1 },
                        );
                        return Math.hypot(
                          target.x - member.point.x,
                          target.z - member.point.z,
                        );
                      },
                    ),
                  ),
            ),
          ),
          ...ownSlots.flatMap(formationSlotGroundSampleTimes),
        ]),
      ].sort((left: number, right: number): number => left - right);
      // Where it was staged is measured only when the unit is ever there: with no
      // cue it never moves, and with a cue starting after zero it stands still
      // until then. A cue starting at zero means the unit begins somewhere its
      // design bounds never describe, and measuring those would refuse a shot for
      // a position it never holds.
      //
      // Asked of the earliest sampled time itself. A unit with no cue has none,
      // which is the same answer as a cue that starts later, and reading it once
      // spares a fallback for a `times` that cannot be empty when `own` is not:
      // a branch nothing can reach is a branch nothing can test.
      const first: number = times[0];
      const resting: boolean = first === undefined || first > 0;
      // Walked rather than collected, and stopped at the first escape. A cue is
      // sampled up to the cap, so gathering every member at every sampled time
      // before taking the first would measure a unit hundreds of times over to
      // report the moment it already found.
      let escape: IValidateFormationGroundEscape | null = null;
      for (const time of [...(resting ? [null] : []), ...times]) {
        // The rest pass is its own loop rather than a branch inside the moving
        // one. At rest no cue of either kind has begun, so the member is exactly
        // where its design put it and is read as the designed point rather than
        // through an identity transform that would only round it -- and asking
        // the question here is what tells the sampler below that it has a time.
        if (time === null) {
          for (const member of members.values()) {
            const off: IValidateFormationGroundOff | null = formationGroundEscape(
              space,
              member.point,
            );
            if (off === null) continue;
            escape = { time, place: member.point, ...off };
            break;
          }
          if (escape !== null) break;
          continue;
        }
        const motion: IAutoMovieSampledFormationMotion =
          AutoMovieEnginePopulationFormation.sampleFormationMotion(
            own,
            formation.id,
            time,
          );
        for (const member of members.values()) {
          // Re-read where the design puts this member when a cue is re-forming
          // the unit: the arrangement itself is moving, so the point the cached
          // sweep found is where the member stood before the re-form began. Read
          // once per member per sampled time, and only when a re-form is under
          // way -- a unit that keeps its arrangement pays nothing.
          const designed: IAutoMovieVector3 =
            motion.reform === null
              ? member.point
              : AutoMovieEnginePopulationFormation.formationSlotPosition(formation, member.slot, motion.reform);
          const placed: IAutoMovieFormationSlotPlacement = AutoMovieEnginePopulationFormation.placeFormationSlot({
            position: designed,
            facingDeg: formation.facingDeg,
            anchor: formation.anchor,
            baseFacingDeg: formation.facingDeg,
            unit: motion,
            member: AutoMovieEnginePopulationFormation.sampleFormationSlotMotion(
              ownSlots,
              formation.id,
              member.slot,
              time,
            ),
          });
          // A member the shot has taken out is standing nowhere, so no surface
          // has to carry it. Refusing a shot for a member nobody can see is the
          // false refusal this gate exists never to make.
          if (placed.present === false) continue;
          const off: IValidateFormationGroundOffShape | null =
            formationGroundEscape(space, placed.position);
          if (off === null) continue;
          escape = { time, place: placed.position, ...off };
          break;
        }
        if (escape !== null) break;
      }
      if (escape === null) continue;
      diagnostics.push(
        engineDiagnostic(
          contract.id,
          `formation:${formation.id}`,
          // Reported to the millimetre and the millisecond. A sampled interior
          // time and a turned member are both long fractions, and a diagnostic an
          // author reads to find a place on a field gains nothing from the digits
          // below that. Only the reading is rounded; the comparison above is not.
          `must stand on the space this shot staged, but ${
            escape.time === null
              ? "a member of it stands at"
              : `at ${roundToThousandths(escape.time)}s its cue takes a member of it to`
          } (${roundToThousandths(escape.place.x)}, ${roundToThousandths(escape.place.z)}) ${
            escape.carried === null
              ? "where no walkable surface carries it"
              : `at ${roundToThousandths(escape.place.y)}m, below the ${roundToThousandths(escape.carried)}m the surface there stands at`
          }`,
        ),
      );
    }
    return diagnostics;
  }

  /**
   * Place sampled members in a spatial grid and compare both same-unit and
   * cross-unit distances against height-overlapping runtime columns across
   * every LOD pair.
   */
  export function validateAutoMovieFormationOverlap(
    contract: Pick<IAutoMovieShotContract, "id">,
    value: IAutoMovieValidateFormationOverlap.IValue,
  ): IAutoMovieDiagnostic[] {
    const runtimes: Map<string, IAutoMovieModel> = new Map(
      value.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
        model.id,
        model,
      ]),
    );
    const columnsByRuntime: Map<string, IAutoMovieModelColumn[]> = new Map();
    function columnsFor(id: string): IAutoMovieModelColumn[] {
      const remembered: IAutoMovieModelColumn[] | undefined =
        columnsByRuntime.get(id);
      if (remembered !== undefined) return remembered;
      const runtime: IAutoMovieModel | undefined = runtimes.get(id);
      if (runtime === undefined) return [];
      const columns: IAutoMovieModelColumn[] = modelColumns(runtime);
      columnsByRuntime.set(id, columns);
      return columns;
    }
    const units: IValidateAutoMovieFormationOverlapFormationOverlapUnit[] = value.formations.flatMap(
      (
        formation: Pick<
          IAutoMovieFormationDesign,
          "id" | "count" | "layout" | "anchor" | "facingDeg" | "seed"
        > &
          IAutoMovieFormationGrounding & {
            lod: ReadonlyArray<{ runtimeModel: string }>;
          },
        index: number,
      ): IValidateAutoMovieFormationOverlapFormationOverlapUnit[] => {
        const tiers: IAutoMovieModelColumn[][] = formation.lod.map(
          (tier: { runtimeModel: string }): IAutoMovieModelColumn[] =>
            columnsFor(tier.runtimeModel),
        );
        // A unit with a tier this shot does not carry, or one whose geometry fills
        // no column at all, has no size this gate can prove. Measuring it against
        // a stand-in number is how a gate starts refusing productions that were
        // correct, so it is left alone instead.
        return tiers.length === 0 ||
          tiers.some(
            (columns: IAutoMovieModelColumn[]): boolean => columns.length === 0,
          )
          ? []
          : [
              {
                index,
                formation,
                members: formationOverlapMembers(formation),
                tiers,
              },
            ];
      },
    );
    if (units.length === 0) return [];
    const cues: readonly IAutoMovieFormationMotion[] =
      value.formationMotions ?? [];
    const slotCues: readonly IAutoMovieFormationSlotMotion[] =
      value.formationSlotMotions ?? [];
    // One cell wide enough that no pair inside its own clearance can fall outside
    // the ring of cells around either of them. A height difference narrows a
    // clearance and never widens it, so twice the widest column in the shot bounds
    // every clearance there is.
    const cell: number =
      2 *
      Math.max(
        ...units.flatMap((unit: IValidateAutoMovieFormationOverlapFormationOverlapUnit): number[] =>
          unit.tiers.flatMap(
            (columns: readonly IAutoMovieModelColumn[]): number[] =>
              columns.map(
                (column: IAutoMovieModelColumn): number => column.radius,
              ),
          ),
        ),
      );
    const found: Map<string, IValidateFormationOverlapFoundEntry> = new Map<
      string,
      {
        time: number;
        left: IFormationOverlapPlacement;
        right: IFormationOverlapPlacement;
        apart: number;
        clearance: number;
      }
    >();
    for (const time of formationOverlapSampleTimes(cues, slotCues)) {
      const grid: Map<string, IFormationOverlapPlacement[]> = new Map<
        string,
        IFormationOverlapPlacement[]
      >();
      for (const unit of units) {
        const motion: IAutoMovieSampledFormationMotion =
          AutoMovieEnginePopulationFormation.sampleFormationMotion(
            cues,
            unit.formation.id,
            time,
          );
        for (const member of unit.members) {
          // Where the design puts this member NOW: a re-forming unit is moving
          // its own arrangement, so the cached point is where the member stood
          // before the cue began. Members crossing each other mid-re-form is
          // exactly the collision this gate exists to catch.
          const designed: IAutoMovieVector3 =
            motion.reform === null
              ? member.point
              : AutoMovieEnginePopulationFormation.formationSlotPosition(unit.formation, member.slot, motion.reform);
          const placed: IAutoMovieFormationSlotPlacement = AutoMovieEnginePopulationFormation.placeFormationSlot({
            position: designed,
            facingDeg: unit.formation.facingDeg,
            anchor: unit.formation.anchor,
            baseFacingDeg: unit.formation.facingDeg,
            unit: motion,
            member: AutoMovieEnginePopulationFormation.sampleFormationSlotMotion(
              slotCues,
              unit.formation.id,
              member.slot,
              time,
            ),
          });
          if (placed.present === false) continue;
          const here: IFormationOverlapPlacement = {
            unit,
            slot: member.slot,
            point: placed.position,
          };
          const column: number = Math.floor(placed.position.x / cell);
          const row: number = Math.floor(placed.position.z / cell);
          for (let across: number = -1; across <= 1; ++across)
            for (let along: number = -1; along <= 1; ++along)
              for (const other of grid.get(`${column + across}:${row + along}`) ??
                []) {
                // Ordered by the unit each stands in, and every member already in
                // the grid was placed by a unit no later than this one, so one
                // reading of a pair of units is the whole of what it reports.
                const pair: string = `${other.unit.index}:${unit.index}`;
                if (found.has(pair)) continue;
                const clearance: number = formationOverlapClearance(
                  other.unit,
                  unit,
                  here.point.y - other.point.y,
                );
                const apart: number = Math.hypot(
                  here.point.x - other.point.x,
                  here.point.z - other.point.z,
                );
                if (apart >= clearance) continue;
                found.set(pair, {
                  time,
                  left: other,
                  right: here,
                  apart,
                  clearance,
                });
              }
          const key: string = `${column}:${row}`;
          const neighbours: IFormationOverlapPlacement[] | undefined =
            grid.get(key);
          if (neighbours === undefined) grid.set(key, [here]);
          else neighbours.push(here);
        }
      }
    }
    return [...found.values()].map(
      (overlap: {
        time: number;
        left: IFormationOverlapPlacement;
        right: IFormationOverlapPlacement;
        apart: number;
        clearance: number;
      }): IAutoMovieDiagnostic =>
        engineDiagnostic(
          contract.id,
          `formation:${overlap.left.unit.formation.id}`,
          // Reported to the millimetre and the millisecond, the same as every other
          // reading a shot's author reads to find a place on a field. Only the
          // reading is rounded; the comparison above is not.
          `must not stand a member where another body already is, but at ${roundToThousandths(
            overlap.time,
          )}s ${
            overlap.left.unit === overlap.right.unit
              ? `its slots ${overlap.left.slot} and ${overlap.right.slot}`
              : `its slot ${overlap.left.slot} and slot ${overlap.right.slot} of "${overlap.right.unit.formation.id}"`
          } stand ${roundToThousandths(overlap.apart)}m apart at (${roundToThousandths(
            (overlap.left.point.x + overlap.right.point.x) / 2,
          )}, ${roundToThousandths(
            (overlap.left.point.z + overlap.right.point.z) / 2,
          )}), inside the ${roundToThousandths(overlap.clearance)}m their bodies fill`,
        ),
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
    const table: IAutoMovieAffordanceCoupling.IPoint[] = follows.table;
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
    const table: IAutoMovieAffordanceCoupling.IPoint[] = follows.table;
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
   * Validate cue ids, intervals, intensities, compiled stream correspondence,
   * event inclusion and same-zone ordering. Each source cue must match its
   * unique materialized stream's envelope and event binding. Event times must
   * be finite and inside the cue's half-open shot interval.
   */
  export function validateAutoMovieEffects(
    contract: IAutoMovieShotContract,
    value: IAutoMovieCompiledShotSource,
  ): IAutoMovieDiagnostic[] {
    const diagnostics: IAutoMovieDiagnostic[] = [];
    function fail(field: string, expectation: string): void {
      diagnostics.push(engineDiagnostic(contract.id, field, expectation));
    }
    const cues: IAutoMovieShotEffectCue[] = value.effectCues ?? [];
    if (cues.length > 128)
      fail("effectCues", "must contain at most 128 bounded zone activations");
    const ids: Set<string> = new Set<string>();
    const streams: Map<string, IAutoMovieCompiledEffect> = new Map(
      value.effects.map(
        (
          effect: IAutoMovieCompiledEffect,
        ): [string, IAutoMovieCompiledEffect] => [effect.id, effect],
      ),
    );
    const priorByZone: Map<string, IAutoMovieShotEffectCue> = new Map<
      string,
      (typeof cues)[number]
    >();
    const events: Map<string, IAutoMovieShotEventContract> = new Map(
      contract.events.map(
        (
          event: IAutoMovieShotEventContract,
        ): [string, IAutoMovieShotEventContract] => [event.id, event],
      ),
    );
    const samples: Map<string, number> = new Map(
      value.eventSamples.map(
        (sample: { id: string; time: number }): [string, number] => [
          sample.id,
          sample.time,
        ],
      ),
    );
    for (const cue of [...cues].sort(
      (left: IAutoMovieShotEffectCue, right: IAutoMovieShotEffectCue): number =>
        AutoMovieEngineText.compareCodeUnits(left.zone, right.zone) ||
        left.start - right.start ||
        AutoMovieEngineText.compareCodeUnits(left.id, right.id),
    )) {
      const field: string = `effectCue:${cue.id || "(blank)"}`;
      if (ids.has(cue.id)) fail(field, "must have one id unique inside the shot");
      ids.add(cue.id);
      const compiled: IAutoMovieCompiledEffect | undefined = streams.get(cue.id);
      if (compiled === undefined || compiled.zone !== cue.zone)
        fail(
          `${field}.zone`,
          `must reference one current builder-materialized world zone "${cue.zone}"`,
        );
      if (
        compiled !== undefined &&
        (compiled.start !== cue.start ||
          compiled.end !== cue.end ||
          compiled.intensity.from !== cue.intensity.from ||
          compiled.intensity.to !== cue.intensity.to ||
          compiled.event !== cue.event)
      )
        fail(
          `${field}.stream`,
          "must have the same interval, intensity envelope and event as its compiled stream",
        );
      if (
        cue.start < 0 ||
        cue.end <= cue.start ||
        cue.end > contract.durationSeconds
      )
        fail(
          `${field}.time`,
          `must be one positive interval inside 0..${contract.durationSeconds}s`,
        );
      if (
        [cue.intensity.from, cue.intensity.to].some(
          (intensity: number): boolean => intensity < 0 || intensity > 1,
        )
      )
        fail(`${field}.intensity`, "must stay inside the bounded 0..1 envelope");
      if (cue.event !== undefined) {
        const event: IAutoMovieShotEventContract | undefined = events.get(
          cue.event,
        );
        const sample: number | undefined = samples.get(cue.event);
        if (
          event === undefined ||
          sample === undefined ||
          sample < cue.start ||
          sample >= cue.end
        )
          fail(
            `${field}.event`,
            `must name one compiled event realized inside [${cue.start}, ${cue.end})`,
          );
      }
      const prior: IAutoMovieShotEffectCue | undefined = priorByZone.get(
        cue.zone,
      );
      if (prior !== undefined && cue.start < prior.end)
        fail(
          `${field}.start`,
          `must not overlap prior zone cue "${prior.id}" ending at ${prior.end}s`,
        );
      priorByZone.set(cue.zone, cue);
    }
    if (
      value.effects.length !== cues.length ||
      streams.size !== value.effects.length ||
      value.effects.some(
        (effect: IAutoMovieCompiledEffect): boolean =>
          ids.has(effect.id) === false,
      )
    )
      fail(
        "effects",
        "must contain exactly one builder-owned stream for every source cue",
      );
    return diagnostics;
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
   * Record each primitive dimension that is not finite and strictly positive.
   *
   * Adds a range violation with the dimension name appended to `path`. The
   * dimensions use metres. Successful dimensions add no violations.
   *
   * @param shape Primitive recipe using a supported discriminator.
   * @param path Path prefix for the primitive's dimensions.
   * @param collector Recipient of the violations.
   * @throws TypeError for an unknown primitive discriminator.
   */
  export function validateExtents(
    shape: IAutoMoviePrimitiveShape,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    let dims: ReadonlyArray<readonly [string, number]>;
    switch (shape.type) {
      case "box":
        dims = [
          ["width", shape.width],
          ["height", shape.height],
          ["depth", shape.depth],
        ];
        break;
      case "sphere":
        dims = [["radius", shape.radius]];
        break;
      case "plane":
        dims = [
          ["width", shape.width],
          ["depth", shape.depth],
        ];
        break;
      case "cylinder":
      case "cone":
      case "capsule":
        dims = [
          ["radius", shape.radius],
          ["height", shape.height],
        ];
        break;
    }
    for (const [name, value] of dims)
      if (value <= 0)
        collector.push(
          "range",
          `${path}.${name}`,
          `${name} must be > 0, but was ${value}`,
          value,
        );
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

    const snapshots: IValidateFilmContinuitySnapshot[] = props.beats.map(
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

        const samples: IValidateFootSkateSample[] = sampleWindow(
          props.motion,
          props.skeleton,
          contact,
          sampleRate,
          props.jointAxes,
          props.restFrames,
          topology,
        );
        for (let index: number = 1; index < samples.length; index++) {
          const previous: IValidateFootSkatePrevious = samples[index - 1]!;
          const current: IValidateFootSkateCurrent = samples[index]!;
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
            const worst: IValidateGroundContactPenetration = [capsule.from, capsule.to].reduce(
              (
                deepest: IValidateGroundContactPenetration | null,
                endpoint: AutoMovieHumanoidBone,
              ): IValidateGroundContactPenetration => {
                const position: IAutoMovieVector3 =
                  resolved.get(endpoint)!.worldPosition;
                const surfaceY: number = position.y - capsule.radius;
                const minY: number = groundAt(position.x, position.z) - tolerance;
                const candidate: IValidateGroundContactPenetration = {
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
   * Require node channels, matching transform-clip appliers: the pipeline
   * resolves node channels onto scene nodes and honors no other target on a
   * transform clip.
   */
  export function validateHonorableChannel(
    channel: IAutoMovieChannel,
    path: string,
    violations: IAutoMovieConstraintViolation[],
  ): void {
    if (channel.kind !== "node")
      pushViolation(
        violations,
        "type",
        `${path}.kind`,
        `clip track channel kind must be "node"; the pipeline resolves node channels (translation/rotation/scale/weights) onto scene nodes and honors no other target on a transform clip (a light change belongs in the shot's lightMotions), but was ${JSON.stringify(channel.kind)}`,
        channel.kind,
      );
  }

  /**
   * Check ordered degree intervals and whether the admitted flexion/abduction
   * box reaches the declared swing cone.
   */
  export function validateJointConstraint(
    constraint: IAutoMovieJointConstraint,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    for (const axis of CONSTRAINT_AXES) {
      const range: IAutoMovieAngleRange | null = constraint[axis];
      if (range !== null) validateAngleRange(range, `${path}.${axis}`, collector);
    }

    if (constraint.swingTwist !== undefined && constraint.swingTwist !== null) {
      validateAngleRange(
        constraint.swingTwist.twist,
        `${path}.swingTwist.twist`,
        collector,
      );
      // The swing is read from the flexion and abduction intervals, so a
      // swing-twist joint must have both.
      for (const axis of ["flexion", "abduction"] as const)
        if (constraint[axis] === null)
          collector.push(
            "range",
            `${path}.${axis}`,
            `a swing-twist joint reads its swing from its flexion and abduction ranges, so ${axis} must not be null`,
            null,
          );
    }

    // A flexed abduction ceiling rises from a moving abduction's own ceiling
    // at a positive flexion.
    if (
      constraint.abductionFlexed !== undefined &&
      constraint.abductionFlexed !== null
    ) {
      const flexed: IAutoMovieFlexedAbduction = constraint.abductionFlexed;
      if (
        constraint.abduction === null ||
        flexed.flexion <= 0 ||
        flexed.max < constraint.abduction.max
      )
        collector.push(
          "range",
          `${path}.abductionFlexed`,
          `a flexed abduction ceiling needs a moving abduction, a flexion above 0 and a ceiling at least the abduction's own max, but was flexion ${flexed.flexion}, max ${flexed.max}`,
          flexed.max,
        );
    }

    if (constraint.swingDeg !== undefined && constraint.swingDeg !== null) {
      const swingDeg: number = constraint.swingDeg;
      if (swingDeg <= 0)
        collector.push(
          "range",
          `${path}.swingDeg`,
          `swingDeg must be > 0, but was ${swingDeg}`,
          swingDeg,
        );
      else {
        const flexion: number[] | null = constraintSwingCandidates(
          constraint.flexion,
        );
        const abduction: number[] | null = constraintSwingCandidates(
          constraint.abduction,
        );
        if (flexion === null || abduction === null) return;
        let minimumSwing: number = Number.POSITIVE_INFINITY;
        for (const flex of flexion)
          for (const abduct of abduction)
            minimumSwing = Math.min(minimumSwing, swingConeAngle(flex, abduct));
        if (minimumSwing > swingDeg)
          collector.push(
            "range",
            `${path}.swingDeg`,
            `a swing-coned joint must admit at least one pose: the minimum swing within its flexion/abduction ranges is ${minimumSwing.toFixed(1)} degrees, past this ${swingDeg} degree cone, so no pose satisfies both the ranges and the cone`,
            swingDeg,
          );
      }
    }
  }

  /**
   * Admit a model's gaze declaration against its skeleton.
   *
   * An `"expression"` gaze needs nothing. A `"bone"` gaze needs a skeleton that
   * declares `leftEye` and `rightEye`, and each range finite and at least `0`.
   * Each range must also fit both eyes' range of motion in its direction, read
   * from the bone's constraint or the default humanoid table: down is positive
   * flexion and up negative; toward the model's left is positive twist, which
   * is outward for the left eye and inward for the right. An axis the
   * constraint declares immobile (`null`) holds only `0`, and an eye with no
   * constraint at all bounds nothing. Every other `type` is refused.
   *
   * @param lookAt The model's gaze declaration.
   * @param skeleton The model's rig, or `null` for an unrigged model.
   * @param path Diagnostic path of `lookAt`.
   * @param collector Receives the violations.
   */
  export function validateLookAt(
    lookAt: IAutoMovieLookAt,
    skeleton: IAutoMovieSkeleton | null,
    path: string,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    if (lookAt.type === "expression") return;

    for (const range of RANGES)
      collector.range(`${path}.${range}`, lookAt[range], 0, Infinity, `${range}`);

    for (const eye of EYES) {
      const bone: IAutoMovieBone | undefined = skeleton?.bones.find(
        (entry: IAutoMovieBone): boolean => entry.bone === eye,
      );
      if (bone === undefined) {
        collector.push(
          "type",
          `${path}.type`,
          `a "bone" lookAt turns the eye bones, but the model's skeleton declares no ${eye}`,
          lookAt.type,
        );
        continue;
      }
      const constraint: IAutoMovieJointConstraint | null = getConstraint(
        eye,
        bone.constraint,
      );
      if (constraint === null) continue;
      const left: boolean = eye === "leftEye";
      const limits: Record<AutoMovieLookAtRange, number> = {
        verticalDown: positiveReach(constraint.flexion),
        verticalUp: negativeReach(constraint.flexion),
        horizontalOuter: left
          ? positiveReach(constraint.twist)
          : negativeReach(constraint.twist),
        horizontalInner: left
          ? negativeReach(constraint.twist)
          : positiveReach(constraint.twist),
      };
      for (const range of RANGES)
        if (lookAt[range] > limits[range])
          collector.push(
            "range",
            `${path}.${range}`,
            `${range} turns ${eye} ${lookAt[range]} degrees, beyond the ${limits[range]} degrees its range of motion allows in that direction`,
            lookAt[range],
          );
    }
  }

  /**
   * Admit the optional anisotropy, sheen and specular-intensity lobes of one
   * material: record shapes, `[0, 1]` strengths and roughness, a rotation and a
   * linear sheen colour.
   *
   * Absent lobes are left alone, because omission is the renderer's neutral
   * response. The anisotropy direction image is admitted with every other
   * binding by `materialTextureSlots`, and a part citing an anisotropic
   * material must be a mesh carrying UV0, because the highlight direction is
   * measured in that tangent frame and tessellated primitives emit no texture
   * coordinates.
   */
  export function validateMaterialLobes(
    props: IAutoMovieValidateMaterialLobes.IProps,
  ): void {
    const {
      material,
      path,
      collector,
    }: {
      material: IAutoMovieMaterial;
      path: string;
      collector: IAutoMovieViolationAppendRangeItemsSink;
    } = props;
    const anisotropy: IAutoMovieMaterial["anisotropy"] = material.anisotropy;
    if (anisotropy !== undefined) {
      collector.range(
        `${path}.anisotropy.strength`,
        anisotropy.strength,
        0,
        1,
        "anisotropy strength",
      );
      // The highlight direction lives in the UV0 tangent frame.
      if (anisotropy.strength > 0)
        props.parts.forEach((part: IAutoMovieModelPart, index: number): void => {
          if (
            part.material === material.id &&
            (part.geometry.type !== "mesh" || part.geometry.mesh.uvs === null)
          )
            collector.push(
              "type",
              part.geometry.type === "mesh"
                ? `${props.partsPath}[${index}].geometry.mesh.uvs`
                : `${props.partsPath}[${index}].geometry`,
              `material "${material.id}" is anisotropic, so a part citing it needs a mesh with UV0 for its tangent frame`,
              part.geometry.type === "mesh" ? null : part.geometry.type,
            );
        });
    }
    const sheen: IAutoMovieMaterial["sheen"] = material.sheen;
    if (sheen !== undefined) {
      validateColor(sheen.color, `${path}.sheen.color`, collector);
      collector.range(
        `${path}.sheen.roughness`,
        sheen.roughness,
        0,
        1,
        "sheen roughness",
      );
    }
    if (material.specularIntensity !== undefined)
      collector.range(
        `${path}.specularIntensity`,
        material.specularIntensity,
        0,
        1,
        "specular intensity",
      );
  }

  /**
   * Admit optional overlay lists: their count, strength and optional numeric
   * factors.
   */
  export function validateMaterialOverlays(
    overlays: readonly IAutoMovieMaterialOverlay[] | undefined,
    path: string,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    if (overlays === undefined) return;
    if (overlays.length > MAXIMUM_OVERLAYS)
      collector.push(
        "range",
        path,
        `a material carries at most ${MAXIMUM_OVERLAYS} overlays, but has ${overlays.length}`,
        overlays.length,
      );
    overlays.forEach(
      (overlay: IAutoMovieMaterialOverlay, index: number): void => {
        const at: string = `${path}[${index}]`;
        collector.range(
          `${at}.strength`,
          overlay.strength,
          0,
          1,
          "overlay strength",
        );
        if (overlay.roughness !== undefined)
          collector.range(
            `${at}.roughness`,
            overlay.roughness,
            0,
            1,
            "overlay roughness",
          );
        if (overlay.colorFactor !== undefined)
          for (const channel of ["r", "g", "b"] as const)
            collector.range(
              `${at}.colorFactor.${channel}`,
              overlay.colorFactor[channel],
              0,
              Infinity,
              "overlay colour factor",
            );
        if (overlay.normalScale !== undefined)
          collector.range(
            `${at}.normalScale`,
            overlay.normalScale,
            0,
            Infinity,
            "overlay normal scale",
          );
      },
    );
  }

  /**
   * Admit one material's procedural surface: a safe-integer seed within [0, 2⁵³
   * − 1], a positive scale, two linear colours, two roughness values within [0,
   * 1], a nonnegative relief, an axis exactly when the kind is directional, and
   * a pattern piece's positive tile lengths.
   *
   * A material that also binds `baseColorTexture` or `metallicRoughnessTexture`
   * is refused at `procedural`, since both would state its colour and
   * roughness. A piece samples its sheet through UV0, so every part citing a
   * material whose surface has a piece must be a mesh with UV0. An absent
   * surface is left alone.
   */
  export function validateMaterialProcedural(
    props: IAutoMovieValidateMaterialProcedural.IProps,
  ): void {
    const material: IAutoMovieMaterial = props.material;
    const collector: IAutoMovieViolationAppendSurfaceItemsSink = props.collector;
    const surface: IAutoMovieProceduralSurface | undefined = material.procedural;
    if (surface === undefined) return;
    const path: string = `${props.path}.procedural`;
    if (
      (material.baseColorTexture ?? null) !== null ||
      (material.metallicRoughnessTexture ?? null) !== null
    )
      collector.push(
        "type",
        path,
        "a procedural surface states base colour and roughness, so the material may not also bind baseColorTexture or metallicRoughnessTexture",
        surface.kind,
      );
    if (surface.seed < 0 || surface.seed > 4294967295)
      collector.push(
        "range",
        `${path}.seed`,
        "procedural seed must be a safe integer within [0, 4294967295]",
        surface.seed,
      );
    collector.positive(`${path}.scale`, surface.scale, "procedural scale");
    surface.colors.forEach((color: IAutoMovieColor, index: number): void =>
      validateColor(color, `${path}.colors[${index}]`, collector),
    );
    collector.range(
      `${path}.roughness.atZero`,
      surface.roughness.atZero,
      0,
      1,
      "procedural roughness",
    );
    collector.range(
      `${path}.roughness.atOne`,
      surface.roughness.atOne,
      0,
      1,
      "procedural roughness",
    );
    collector.range(
      `${path}.relief`,
      surface.relief,
      0,
      Infinity,
      "procedural relief",
    );
    const directional: boolean = DIRECTIONAL.includes(surface.kind);
    if (surface.axis === undefined) {
      if (directional)
        collector.push(
          "type",
          `${path}.axis`,
          `a ${surface.kind} surface needs an axis`,
          undefined,
        );
    } else if (!directional)
      collector.push(
        "type",
        `${path}.axis`,
        "only wood, fabric and brushedMetal surfaces take an axis",
        surface.axis,
      );
    else collector.direction(`${path}.axis`, surface.axis, "procedural axis");
    if (surface.piece !== undefined) validatePiece(surface.piece, path, props);
  }

  /**
   * Admit one material's wear record: a safe-integer seed within [0, 2⁵³ − 1],
   * at least one of `edge` and `grime`, and in each present layer a linear
   * colour, a roughness within [0, 1], a width above zero and an amount within
   * (0, 1]. An absent record is left alone; findings are reported at each
   * field's own path.
   *
   * @param wear The `wear` field.
   * @param path Diagnostic path of the field.
   * @param collector Caller-owned sink receiving findings in field order.
   */
  export function validateMaterialWear(
    wear: IAutoMovieMaterialWear | undefined,
    path: string,
    collector: IAutoMovieViolationAppendSink.IPositiveRangeItems,
  ): void {
    if (wear === undefined) return;
    if (wear.seed < 0 || wear.seed > 4294967295)
      collector.push(
        "range",
        `${path}.seed`,
        "wear seed must be a safe integer within [0, 4294967295]",
        wear.seed,
      );
    if (wear.edge === undefined && wear.grime === undefined)
      collector.push(
        "type",
        path,
        "wear needs an edge layer, a grime layer or both",
        wear,
      );
    for (const name of ["edge", "grime"] as const) {
      const layer: IAutoMovieMaterialWear["edge"] = wear[name];
      if (layer === undefined) continue;
      const at: string = `${path}.${name}`;
      validateColor(layer.color, `${at}.color`, collector);
      collector.range(`${at}.roughness`, layer.roughness, 0, 1, "wear roughness");
      collector.positive(`${at}.width`, layer.width, "wear width");
      if (layer.amount <= 0 || layer.amount > 1)
        collector.push(
          "range",
          `${at}.amount`,
          "wear amount must lie within (0, 1]",
          layer.amount,
        );
    }
  }

  /**
   * Admit the images a model carries: unique ids, strict base64 data, and a PNG
   * header inside the subset the viewer decodes.
   *
   * The header is the IHDR chunk (W3C PNG, 2nd edition, section 11.2.2): a
   * 13-byte body whose bit depth must be 8, colour type 0, 2, 4 or 6,
   * compression, filter and interlace methods 0, and whose edges must be
   * positive and at most `AutoMovieEngineMaxTextureEdge`. Only the first 44
   * base64 characters are decoded, so a corrupt compressed stream or a wrong
   * checksum after the header passes here and is refused when the viewer
   * decodes the image.
   */
  export function validateModelImages(
    images: readonly IAutoMovieImage[] | undefined,
    path: string,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    if (images === undefined) return;
    const ids: [string, string][] = [];
    images.forEach((image: IAutoMovieImage, index: number): void => {
      const at: string = `${path}[${index}]`;
      ids.push([image.id, `${at}.id`]);
      if (image.data.length === 0 || !BASE64.test(image.data)) {
        collector.push(
          "type",
          `${at}.data`,
          "image data must be nonempty padded standard base64 without a data: prefix",
          image.data.slice(0, 32),
        );
        return;
      }
      const header: string = atob(image.data.slice(0, HEADER_CHARACTERS));
      const bytes: Uint8Array = Uint8Array.from(
        header,
        (character: string): number => character.charCodeAt(0),
      );
      const facts: IAutoMovieTextureImageFacts | null =
        bytes.length < 29 ? null : readAutoMovieImageFacts(bytes);
      if (facts === null || facts.mediaType !== "image/png") {
        collector.push(
          "type",
          `${at}.data`,
          "image data must be a PNG beginning with its IHDR chunk",
          image.data.slice(0, 32),
        );
        return;
      }
      const length: number =
        (bytes[8]! << 24) | (bytes[9]! << 16) | (bytes[10]! << 8) | bytes[11]!;
      if (
        length !== 13 ||
        bytes[24] !== 8 ||
        !COLOUR_TYPES.has(bytes[25]!) ||
        bytes[26] !== 0 ||
        bytes[27] !== 0 ||
        bytes[28] !== 0
      )
        collector.push(
          "type",
          `${at}.data`,
          "image must be a non-interlaced 8-bit greyscale, greyscale-alpha, RGB or RGBA PNG",
          {
            bitDepth: bytes[24],
            colourType: bytes[25],
            compression: bytes[26],
            filter: bytes[27],
            interlace: bytes[28],
          },
        );
      for (const edge of ["width", "height"] as const)
        collector.range(
          `${at}.data`,
          facts[edge],
          1,
          AutoMovieEngineMaxTextureEdge,
          `image ${edge}`,
        );
    });
    validateUniqueValues(ids, "image id", collector);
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

    const byId: Map<string, IIndexedNode> = new Map();
    tree.forEach((node: IAutoMovieScriptNode, i: number): void => {
      const np: string = `${path}[${i}]`;
      const existing: IIndexedNode | undefined = byId.get(node.id);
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

    const roots: IIndexedNode[] = tree.flatMap(
      (node: IAutoMovieScriptNode, index: number): IIndexedNode[] =>
        node.parent === null ? [{ node, index }] : [],
    );
    if (roots.length !== 1)
      out.push(
        "type",
        path,
        `the refinement tree needs exactly one root (parent: null), but found ${roots.length}`,
        roots.map((entry: IIndexedNode): string => entry.node.id),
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
        const parent: IIndexedNode | undefined = byId.get(node.parent);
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
              const first: IValidateSelfIntersectionFirst = resolveCapsule(
                pair.first,
                resolved,
              );
              const second: IValidateSelfIntersectionSecond = resolveCapsule(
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
   * Require one connected root and resolvable acyclic ancestry using declared
   * names, parent edges and traversal.
   */
  export function validateSkeletonGraph(
    skeleton: IAutoMovieSkeleton,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const names: Set<AutoMovieHumanoidBone> = new Set(
      skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );
    const roots: string[] = [];
    skeleton.bones.forEach((bone: IAutoMovieBone, i: number): void => {
      if (bone.parent === null) roots.push(bone.bone);
      else if (!names.has(bone.parent))
        collector.push(
          "type",
          `${path}.bones[${i}].parent`,
          `parent "${bone.parent}" is not a bone of this skeleton`,
          bone.parent,
        );
    });
    if (roots.length !== 1) {
      collector.push(
        "type",
        `${path}.bones`,
        `a skeleton needs exactly one root bone (parent: null), but found ${roots.length}`,
        roots,
      );
      return;
    }

    const children: Map<string, string[]> = new Map<string, string[]>();
    for (const bone of skeleton.bones) {
      if (bone.parent === null) continue;
      const list: string[] = children.get(bone.parent) ?? [];
      list.push(bone.bone);
      children.set(bone.parent, list);
    }
    const reached: Set<string> = new Set<string>();
    const queue: string[] = [roots[0]!];
    while (queue.length > 0) {
      const name: string = queue.pop()!;
      if (reached.has(name)) continue;
      reached.add(name);
      queue.push(...(children.get(name) ?? []));
    }
    skeleton.bones.forEach((bone: IAutoMovieBone, i: number): void => {
      if (!reached.has(bone.bone))
        collector.push(
          "type",
          `${path}.bones[${i}]`,
          `bone "${bone.bone}" is not reachable from the root "${roots[0]}" (a detached cycle cannot be posed)`,
          bone.bone,
        );
    });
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
   * Admit a structured texture binding's coordinate set, color space and
   * transform scale against the slot's expected decoding. A legacy asset id
   * string carries none of those and is left alone.
   */
  export function validateTextureBinding(
    binding: AutoMovieTextureBinding | null | undefined,
    path: string,
    expectedColorSpace: "srgb" | "linear",
    collector: IAutoMovieViolationAppendSink,
  ): void {
    if (binding === undefined || binding === null) return;
    validateTextureReference(
      AutoMovieEngineRenderTexture.normalizeBinding(binding, expectedColorSpace),
      path,
      expectedColorSpace,
      collector,
    );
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

  /*
   * Require length divisible by tuple arity and inspect every indexed scalar.
   *
   * One owner serves position/normal/UV/color/index tuple layout checks.
   *
   * Sparse holes are inspected as undefined and diagnosed rather than skipped by
   * forEach.
   *
   * Arity faults use the buffer path; finite faults use the precise element
   * index.
   *
   * B scalars take O(B) work with constant loop storage.
   *
   * All mesh tuple attributes reuse the same finite/layout predicate.
   *
   * Only collector rows remain; numeric buffers stay borrowed and no copy is
   * retained.
   */
  function validateTupleBuffer(
    buffer: number[],
    tupleSize: number,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    if (buffer.length % tupleSize !== 0)
      collector.push(
        "type",
        path,
        `buffer length must be a multiple of ${tupleSize}, but was ${buffer.length}`,
        buffer.length,
      );
  }

  /*
   * Require exact scalar count against the supplied per-vertex cardinality.
   *
   * The attribute/skin owner supplies the semantic expected length/message.
   *
   * No truncation or padding makes a mismatched resident buffer valid.
   *
   * Mismatch diagnostics include actual and expected lengths at the buffer path.
   *
   * One length comparison plus failure text costs bounded work.
   *
   * Normal/UV/color/relief/skin fields share this cardinality check.
   *
   * Buffers remain borrowed and only caller-owned diagnostics escape.
   */
  function validateBufferLength(
    buffer: number[],
    expected: number,
    path: string,
    message: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    if (buffer.length !== expected)
      collector.push(
        "type",
        path,
        `${message}; expected length ${expected}, but was ${buffer.length}`,
        buffer.length,
      );
  }

  /*
   * Require four references/weights per vertex, declared unique joints, dense
   * bounded weights/references and weight sums within1e-6 of one.
   *
   * Shared length/range owners supply scalar diagnostics while this helper owns
   * skin packing.
   *
   * Zero-valued influences still require valid joint references; sparse holes are
   * diagnosed and excluded from sum evaluation.
   *
   * Four-influence layout and exact joint/reference/weight paths are stated.
   *
   * J joints and I influences are scanned linearly; each vertex checks four
   * values with bounded temporary slices.
   *
   * One joint seen set shares duplicate lookup for this skin; current buffers are
   * not cached.
   *
   * Seen/slice storage releases and the collector owns faults; no skeletal
   * renderer or buffer handle remains.
   */
  function validateMeshSkin(
    skin: IAutoMovieMeshSkin,
    vertexCount: number,
    path: string,
    boneNames: ReadonlySet<string>,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    const expectedInfluences: number = vertexCount * 4;
    validateBufferLength(
      skin.boneIndices,
      expectedInfluences,
      `${path}.boneIndices`,
      "boneIndices must contain four joint references per position vertex",
      collector,
    );
    validateBufferLength(
      skin.weights,
      expectedInfluences,
      `${path}.weights`,
      "weights must contain four influence values per position vertex",
      collector,
    );

    const seen: Set<string> = new Set<string>();
    for (let i: number = 0; i < skin.joints.length; ++i) {
      const joint: AutoMovieHumanoidBone = skin.joints[i]!;
      if (!boneNames.has(joint))
        collector.push(
          "type",
          `${path}.joints[${i}]`,
          `skin joint "${joint}" is not a bone of this model's skeleton`,
          joint,
        );
      if (seen.has(joint))
        collector.push(
          "type",
          `${path}.joints[${i}]`,
          `skin joint "${joint}" is duplicated`,
          joint,
        );
      seen.add(joint);
    }

    for (let i: number = 0; i < skin.boneIndices.length; ++i) {
      const index: number = skin.boneIndices[i]!;
      const valid: boolean = index >= 0 && index < skin.joints.length;
      if (!valid)
        collector.push(
          "range",
          `${path}.boneIndices[${i}]`,
          `bone index must be an integer skin joint reference in [0, ${skin.joints.length - 1}], but was ${index}`,
          index,
        );
    }

    for (let i: number = 0; i < skin.weights.length; ++i)
      collector.range(`${path}.weights[${i}]`, skin.weights[i]!, 0, 1, "weight");

    for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
      const offset: number = vertex * 4;
      const weights: number[] = skin.weights.slice(offset, offset + 4);
      if (weights.length === 4) {
        const sum: number = weights.reduce(
          (a: number, b: number): number => a + b,
          0,
        );
        if (Math.abs(sum - 1) > 1e-6)
          collector.push(
            "range",
            `${path}.weights[${offset}]`,
            `vertex ${vertex} skin weights must sum to 1, but summed to ${sum}`,
            weights,
          );
      }
    }
  }

  /*
   * Require each morph target to carry a unique name, one delta triple per
   * vertex for positions and for non-null normals, and, when driven, a skeleton
   * bone, a nonempty strictly increasing curve and a name no expression
   * writes.
   *
   * Expressions write preset and ARKit names after the pose, matching ignoring
   * case, so a driven target under such a name would lose its weight every
   * frame.
   *
   * T targets over V vertices cost O(T V) with one name set and one folded
   * expression-name set per call.
   *
   * Only collector rows remain; buffers stay borrowed.
   */
  function validateMeshTargets(
    targets: IAutoMovieMeshMorphTarget[],
    vertexCount: number,
    path: string,
    boneNames: ReadonlySet<string>,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const names: Set<string> = new Set<string>();
    const expressionNames: Set<string> = new Set<string>(
      [...AutoMovieEngineExpressionPresets, ...AutoMovieEngineArkitChannels].map(
        (name: string): string => name.toLowerCase(),
      ),
    );
    targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
      const tp: string = `${path}[${i}]`;
      if (names.has(target.name))
        collector.push(
          "type",
          `${tp}.name`,
          `morph target name "${target.name}" is duplicated`,
          target.name,
        );
      names.add(target.name);
      validateTupleBuffer(target.positions, 3, `${tp}.positions`, collector);
      validateBufferLength(
        target.positions,
        vertexCount * 3,
        `${tp}.positions`,
        "morph target positions must contain one delta triple per position vertex",
        collector,
      );
      if (target.normals !== null) {
        validateTupleBuffer(target.normals, 3, `${tp}.normals`, collector);
        validateBufferLength(
          target.normals,
          vertexCount * 3,
          `${tp}.normals`,
          "morph target normals must contain one delta triple per position vertex",
          collector,
        );
      }
      const driver: IAutoMovieMorphTargetDriver | null = target.driver ?? null;
      if (driver === null) return;
      if (expressionNames.has(target.name.toLowerCase()))
        collector.push(
          "type",
          `${tp}.name`,
          `driven morph target "${target.name}" shares its name with an expression preset or ARKit channel, which expressions overwrite`,
          target.name,
        );
      if (!boneNames.has(driver.bone))
        collector.push(
          "type",
          `${tp}.driver.bone`,
          `driver bone "${driver.bone}" is not a bone of this model's skeleton`,
          driver.bone,
        );
      const points: IAutoMovieDrivenCurvePoint[] = driver.curve.points;
      if (points.length === 0)
        collector.push(
          "type",
          `${tp}.driver.curve.points`,
          "driver curve needs at least one point",
          points,
        );
      points.forEach((point: IAutoMovieDrivenCurvePoint, k: number): void => {
        const pp: string = `${tp}.driver.curve.points[${k}]`;
        if (k > 0 && point.source <= points[k - 1]!.source)
          collector.push(
            "range",
            `${pp}.source`,
            `curve sources must strictly increase, but ${point.source} follows ${points[k - 1]!.source}`,
            point.source,
          );
      });
    });
  }

  /*
   * Absolute slack for normalized UV spans and relative multiplier slack for
   * surface-metre tile comparisons.
   */
  const SCALE_EPSILON: number = 1e-9;

  /*
   * Fold resident mesh UV pairs into positive U/V bounding spans.
   *
   * UV coordinates are measured directly rather than inferred from world
   * dimensions.
   *
   * Primitive/missing/degenerate UVs return null, and trailing
   * unmatched scalars are left to mesh admission.
   *
   * Output spans are coordinate units, not geometric metres by themselves.
   *
   * V UV scalars cost O(V) arithmetic and constant min/max state.
   *
   * The coordinator computes one span per part for all its bindings.
   *
   * Only two scalars return; UV buffers remain borrowed.
   */
  function surfaceSpan(part: IAutoMovieModelPart): ISurfaceSpanResult | null {
    if (part.geometry.type !== "mesh") return null;
    const uvs: number[] | null = part.geometry.mesh.uvs;
    if (uvs === null || uvs.length < 2) return null;
    let minU: number = Infinity;
    let maxU: number = -Infinity;
    let minV: number = Infinity;
    let maxV: number = -Infinity;
    for (let i: number = 0; i + 1 < uvs.length; i += 2) {
      const u: number = uvs[i]!;
      const v: number = uvs[i + 1]!;
      minU = Math.min(minU, u);
      maxU = Math.max(maxU, u);
      minV = Math.min(minV, v);
      maxV = Math.max(maxV, v);
    }
    const u: number = maxU - minU;
    const v: number = maxV - minV;
    return u > 0 && v > 0 ? { u, v } : null;
  }

  /*
   * Reject excessive normalized spans or warn when1/abs(scale) exceeds a
   * surface-metre span unless clamped.
   *
   * Two fixed axes carry their own scale/wrap and exact slot path.
   *
   * Omitted/source-uv coordinates are exempt; invalid scale admission belongs to
   * validateTextureBinding.
   *
   * Normalized1e-9 slack, relative tile slack and warning/error distinction are
   * stated.
   *
   * Two axes use constant arithmetic and diagnostic text work.
   *
   * Both axes share the measured part span and existing material/slot identity.
   *
   * Only caller-owned diagnostics remain; no UV rewrite or texture resource is
   * acquired.
   */
  function checkBinding(props: ICheckBindingProps): void {
    const source: AutoMovieTextureCoordinateSource | undefined =
      props.binding.coordinateSource;
    if (source === undefined || source === "source-uv") return;
    const axes: (ICheckBindingAxU | ICheckBindingAxV)[] = [
      {
        name: "u" as const,
        span: props.span.u,
        scale: props.binding.transform?.scale.x,
        wrap: props.binding.sampler?.wrapS,
      },
      {
        name: "v" as const,
        span: props.span.v,
        scale: props.binding.transform?.scale.y,
        wrap: props.binding.sampler?.wrapT,
      },
    ];
    for (const axis of axes) {
      const path: string = `${props.path}.material.${props.slot}.${axis.name}`;
      if (source === "normalized") {
        // A declared normalized set covers its surface exactly once, so a span
        // past one is the declaration disagreeing with the geometry rather than a
        // scale anyone chose. Reported without the transform, because the
        // contradiction is in the set itself.
        if (axis.span > 1 + SCALE_EPSILON)
          props.out.push(
            "type",
            path,
            `part "${props.part.id}" spans ${axis.span} in ${axis.name} but material "${props.material.id}" declares "normalized" texture coordinates on ${props.slot}; a normalized set covers its surface exactly once, so declare "surface-metres" or normalize the set`,
            axis.span,
            axis.span - 1,
          );
        continue;
      }
      // "surface-metres": the span is the surface's own extent and 1 / scale is
      // the tile the finish claims, so the two are directly comparable metres.
      if (axis.scale === undefined) continue;
      if (axis.scale === 0) continue;
      if (axis.wrap === "clamp") continue;
      const tile: number = 1 / Math.abs(axis.scale);
      if (tile <= axis.span * (1 + SCALE_EPSILON)) continue;
      props.out.warn(
        "range",
        path,
        `part "${props.part.id}" spans ${axis.span} m in ${axis.name} but material "${props.material.id}" implies a tile of ${tile} m on ${props.slot}; the surface cannot show one whole turn of a repeating image, so state the tile the surface can carry or clamp the axis to declare a deliberate fit`,
        tile,
        tile - axis.span,
      );
    }
  }

  interface IValidateTextureScaleSpan {
    u: number;
    v: number;
  }

  interface ISurfaceSpanResult {
    u: number;
    v: number;
  }

  interface ICheckBindingPropsSpan {
    u: number;
    v: number;
  }

  interface ICheckBindingAxU {
    name: "u";
    span: number;
    scale: number | undefined;
    wrap: "clamp" | "repeat" | "mirror" | undefined;
  }

  interface ICheckBindingAxV {
    name: "v";
    span: number;
    scale: number | undefined;
    wrap: "clamp" | "repeat" | "mirror" | undefined;
  }

  interface ICheckBindingProps {
    binding: IAutoMovieTextureReference;

    /*
     * The slot's path under the material, such as `overlays[0].baseColorTexture`.
     */
    slot: string;
    span: ICheckBindingPropsSpan;
    part: IAutoMovieModelPart;
    material: IAutoMovieMaterial;
    path: string;
    out: IAutoMovieViolationCollector;
  }

  const DEFAULT_SAMPLE_RATE: number = 24;

  const DEFAULT_HARDNESS: number = 0.5;

  const DEFAULT_PENETRABILITY: number = 0.3;

  const DEFAULT_GAIN: number = 0.05;

  const FALLBACK_NORMAL: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  interface IPenetration {
    frame: number;
    time: number;
    from: AutoMovieHumanoidBone;
    otherFrom: AutoMovieHumanoidBone;
    depth: number;
    pointA: IAutoMovieVector3;
    pointB: IAutoMovieVector3;
  }

  /*
   * Validate every capsule of one actor against its own rig, one violation per
   * fault (all capsules are checked so a correction round sees them together).
   * Returns whether the actor's capsules are all usable.
   */
  function validateActorCapsules(
    actor: IAutoMovieCollisionActor,
    path: string,
    topology: IAutoMovieSkeletonTopology,
    collector: IAutoMovieViolationCollector,
  ): boolean {
    const bones: Set<AutoMovieHumanoidBone> = new Set(
      actor.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );
    const reachable: Set<AutoMovieHumanoidBone> = AutoMovieEngineKinematics.reachableBoneNames(
      actor.skeleton,
      topology,
    );
    let valid: boolean = true;
    actor.capsules.forEach(
      (capsule: IAutoMovieCapsuleProxy, index: number): void => {
        if (
          !validateCapsule(
            capsule,
            `${path}.capsules[${index}]`,
            bones,
            reachable,
            collector,
          )
        )
          valid = false;
      },
    );
    return valid;
  }

  function suggestResponse(
    props: ISuggestResponseProps,
    penetrations: IPenetration[],
    rate: number,
    mapsA: readonly ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>[],
    mapsB: readonly ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>[],
    gain: number,
  ): IAutoMovieCollisionResponse {
    const deepest: IPenetration = [...penetrations].sort(
      (x: IPenetration, y: IPenetration): number => y.depth - x.depth,
    )[0]!;
    const prev: number = Math.max(0, deepest.frame - 1);
    const velA: IAutoMovieVector3 = velocity(
      mapsA,
      deepest.frame,
      prev,
      deepest.from,
      rate,
    );
    const velB: IAutoMovieVector3 = velocity(
      mapsB,
      deepest.frame,
      prev,
      deepest.otherFrom,
      rate,
    );

    const rawNormal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      deepest.pointB,
      deepest.pointA,
    );
    const normal: IAutoMovieVector3 =
      AutoMovieEngineVector3.dot(rawNormal, rawNormal) > 0
        ? rawNormal
        : FALLBACK_NORMAL;

    return AutoMovieEnginePhysics.suggestCollisionResponse({
      a: impactBody(props.a.body, velA, props.a.node),
      b: impactBody(props.b.body, velB, props.b.node),
      normal,
      gainDegPerImpulse: gain,
      chain: [deepest.otherFrom],
      skeleton: props.b.skeleton,
    });
  }

  function velocity(
    maps: readonly ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>[],
    frame: number,
    prev: number,
    bone: AutoMovieHumanoidBone,
    rate: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        maps[frame]!.get(bone)!,
        maps[prev]!.get(bone)!,
      ),
      rate,
    );
  }

  function impactBody(
    body: IAutoMovieBody | null,
    vel: IAutoMovieVector3,
    node: string,
  ): IImpactBodyResult {
    if (body === null || body === undefined)
      throw new Error(
        `actor "${node}" has no authored body for collision response`,
      );
    const restitution: number | undefined = body.restitution;
    if (restitution === undefined)
      throw new Error(
        `body "${node}" has no declared restitution for collision response`,
      );
    return {
      mass: body.mass,
      velocity: vel,
      restitution,
      hardness: DEFAULT_HARDNESS,
      penetrability: DEFAULT_PENETRABILITY,
    };
  }

  function resolveMap(
    actor: IAutoMovieCollisionActor,
    time: number,
    topology: IAutoMovieSkeletonTopology,
  ): Map<AutoMovieHumanoidBone, IAutoMovieVector3> {
    return new Map(
      resolvePose(
        AutoMovieEngineMotionSampling.samplePose(actor.motion, time),
        actor.skeleton,
        actor.jointAxes,
        actor.restFrames,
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
  }

  interface ISuggestResponseProps {
    a: IAutoMovieCollisionActor;
    b: IAutoMovieCollisionActor;
  }

  interface IImpactBodyResult {
    mass: number;
    velocity: IAutoMovieVector3;
    restitution: number;
    hardness: number;
    penetrability: number;
  }

  const DEFAULT_MARGIN: number = 0.02;

  const DEFAULT_VELOCITY: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  const DEFAULT_FALL_DURATION: number = 1;

  const DEFAULT_FPS: number = 30;

  function empty(
    collector: IAutoMovieViolationCollector,
  ): IAutoMovieFreeFallResult {
    return {
      validation: collector.toValidation(),
      events: [],
      trajectory: null,
    };
  }

  /*
   * Measure a support sample: express the observed point in the support's rigid
   * frame, then compare its local Y offset from the anchor with the gap limit and
   * its XZ offset with the slip limit, both in metres.
   */
  function measureSupport(
    props: IAutoMoviePlacedContactSupportProps,
    sample: IAutoMoviePlacedContact.ISupportSample,
  ): IAutoMoviePlacedContact.IResult {
    const { path, maxGap, maxSlip } = props;
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    validateFrame(sample.frame, `${path}.frame`, "support frame", collector);
    collector.range(`${path}.maxGap`, maxGap, 0, Infinity, "normal gap limit");
    collector.range(
      `${path}.maxSlip`,
      maxSlip,
      0,
      Infinity,
      "tangential slip limit",
    );
    if (collector.items.length !== 0)
      return { success: false, type: "invalid", violations: collector.items };

    const local: IAutoMovieVector3 = localPosition(
      sample.point,
      sample.frame.position,
      AutoMovieEngineQuaternion.inverse(sample.frame.rotation),
    );
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      local,
      sample.anchor,
    );
    const gap: number = delta.y;
    const slip: number = Math.hypot(delta.x, delta.z);
    if (Math.abs(gap) === Infinity || Math.abs(slip) === Infinity) {
      collector.range(
        `${path}.gap`,
        gap,
        -Number.MAX_VALUE,
        Number.MAX_VALUE,
        "signed support gap in metres",
      );
      collector.range(
        `${path}.slip`,
        slip,
        0,
        Number.MAX_VALUE,
        "tangential support slip in metres",
      );
      return { success: false, type: "invalid", violations: collector.items };
    }
    collector.range(
      `${path}.gap`,
      gap,
      -maxGap,
      maxGap,
      "signed support gap in metres",
    );
    collector.range(
      `${path}.slip`,
      slip,
      0,
      maxSlip,
      "tangential support slip in metres",
    );
    return {
      success: true,
      kind: "support",
      gap,
      slip,
      violations: collector.items,
    };
  }

  /*
   * Measure a grip sample: express the prop's frame in the hand's frame, then
   * compare its distance and shortest rotation from the expected relative frame
   * with the limits, in metres and radians.
   */
  function measureGrip(
    props: IAutoMoviePlacedContactGripProps,
    sample: IAutoMoviePlacedContact.IGripSample,
  ): IAutoMoviePlacedContact.IResult {
    const { path, maxDistance, maxAngle } = props;
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    validateFrame(sample.hand, `${path}.hand`, "grip socket", collector);
    validateFrame(sample.prop, `${path}.prop`, "held prop", collector);
    validateFrame(
      sample.expected,
      `${path}.expected`,
      "expected grip offset",
      collector,
    );
    collector.range(
      `${path}.maxDistance`,
      maxDistance,
      0,
      Infinity,
      "grip separation limit",
    );
    collector.range(`${path}.maxAngle`, maxAngle, 0, Math.PI, "grip angle limit");
    if (collector.items.length !== 0)
      return { success: false, type: "invalid", violations: collector.items };

    const inverseHand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      sample.hand.rotation,
    );
    const position: IAutoMovieVector3 = localPosition(
      sample.prop.position,
      sample.hand.position,
      inverseHand,
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      inverseHand,
      sample.prop.rotation,
    );
    const distance: number = AutoMovieEngineVector3.distance(
      position,
      sample.expected.position,
    );
    const angle: number = AutoMovieEngineQuaternion.angle(
      rotation,
      sample.expected.rotation,
    );
    if (Math.abs(distance) === Infinity || Math.abs(angle) === Infinity) {
      collector.range(
        `${path}.distance`,
        distance,
        0,
        Number.MAX_VALUE,
        "grip separation in metres",
      );
      collector.range(
        `${path}.angle`,
        angle,
        0,
        Math.PI,
        "grip angle in radians",
      );
      return { success: false, type: "invalid", violations: collector.items };
    }
    collector.range(
      `${path}.distance`,
      distance,
      0,
      maxDistance,
      "grip separation in metres",
    );
    collector.range(`${path}.angle`, angle, 0, maxAngle, "grip angle in radians");
    return {
      success: true,
      kind: "grip",
      distance,
      angle,
      violations: collector.items,
    };
  }

  /*
   * Admit a rigid frame's unit rotation, appending a failure at its field path.
   */
  function validateFrame(
    frame: IAutoMovieRigidTransform,
    path: string,
    label: string,
    collector: AutoMovieEngineViolationCollector,
  ): void {
    collector.unitQuaternion(
      `${path}.rotation`,
      frame.rotation,
      `${label} rotation`,
    );
  }

  /*
   * A world point expressed in the frame at `origin` whose inverse orientation is
   * given.
   */
  function localPosition(
    point: IAutoMovieVector3,
    origin: IAutoMovieVector3,
    inverseOrientation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverseOrientation,
      AutoMovieEngineVector3.subtract(point, origin),
    );
  }

  /*
   * Compare a continuous endpoint pair: admit both clocks, transforms and limits,
   * then measure translation distance in metres and shortest rotation in radians
   * against the limits. A cut or declared break is excluded and a missing
   * endpoint is unsupported.
   */
  function measureStep(
    props: IAutoMoviePlacedContinuityStepProps,
  ): IAutoMoviePlacedContinuity.IResult {
    const { path, boundary, before, after, maxDistance, maxAngle } = props;
    if (boundary === "cut" || boundary === "discontinuity")
      return { success: false, type: "excluded" };
    if (boundary === "unavailable" || before === undefined || after === undefined)
      return { success: false, type: "unsupported" };

    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    collector.range(
      `${path}.before.seconds`,
      before.seconds,
      0,
      Infinity,
      "outgoing film time",
    );
    collector.range(
      `${path}.after.seconds`,
      after.seconds,
      0,
      Infinity,
      "incoming film time",
    );
    if (after.seconds < before.seconds)
      collector.push(
        "temporal",
        `${path}.after.seconds`,
        "incoming film time must follow or coincide with outgoing film time",
        after.seconds,
      );
    validateTransformScalars({
      transform: before.transform,
      path: `${path}.before.transform`,
      label: "outgoing transform",
      collector,
    });
    validateTransformScalars({
      transform: after.transform,
      path: `${path}.after.transform`,
      label: "incoming transform",
      collector,
    });
    if (maxDistance !== undefined)
      collector.range(
        `${path}.maxDistance`,
        maxDistance,
        0,
        Infinity,
        "displacement limit",
      );
    if (maxAngle !== undefined)
      collector.range(
        `${path}.maxAngle`,
        maxAngle,
        0,
        Math.PI,
        "angular displacement limit",
      );
    if (collector.items.length !== 0)
      return { success: true, violations: collector.items };

    const distance: number = AutoMovieEngineVector3.distance(
      before.transform.translation,
      after.transform.translation,
    );
    const angle: number = AutoMovieEngineQuaternion.angle(
      before.transform.rotation,
      after.transform.rotation,
    );
    collector.range(
      `${path}.distance`,
      distance,
      0,
      maxDistance ?? Infinity,
      "displacement in metres",
    );
    collector.range(
      `${path}.angle`,
      angle,
      0,
      maxAngle ?? Math.PI,
      "shortest angular displacement in radians",
    );
    return {
      success: true,
      violations: collector.items,
      motion: { distance, angle },
    };
  }

  /*
   * A finite world box prepared once for this part.
   */
  interface IPreparedPart {
    /*
     * Borrowed evaluated geometry and stable path.
     */
    source: IAutoMovieSceneCollision.IPart;
    /*
     * Conservative box used only to reject candidate pairs.
     */
    bounds: IAutoMovieSubjectBox;
    /*
     * Native-query precision margin in metres at this coordinate scale.
     */
    margin: number;
  }

  /*
   * Candidate refinement over parts that share a world envelope.
   */
  interface IMeasureSceneCollisionRegion {
    /*
     * Stable key used to order deterministic refinement.
     */
    id: string;
    /*
     * Union of all conservative part bounds.
     */
    bounds: IAutoMovieSubjectBox;
    /*
     * Prepared members in stable path order.
     */
    parts: IPreparedPart[];
  }

  /*
   * One independent part or an explicitly managed group.
   */
  interface IGroup extends IRegion {
    /*
     * Narrower envelopes inside this group: null without refinement, undefined
     * until an external overlap needs them.
     */
    regions: IMeasureSceneCollisionRegion[] | null | undefined;
  }

  /*
   * Prepare one reusable envelope per admitted leaf and group.
   */
  function prepareGroups(
    parts: readonly IAutoMovieSceneCollision.IPart[],
    refine: boolean,
    unbounded: string[],
    proxyParts: string[],
    internal: Map<string, IAutoMovieSceneCollision.IGroup>,
  ): IGroup[] {
    const byGroup: Map<string, IPreparedPart[]> = new Map();
    const ids: Set<string> = new Set();
    for (const part of parts) {
      if (ids.has(part.id))
        throw new Error("Scene collision parts need distinct paths");
      ids.add(part.id);
      if (part.region !== undefined && part.group === undefined)
        throw new Error("Scene collision regions need a managed group");

      const group: IAutoMovieSceneCollision.IGroup | undefined = part.group;
      const id: string = JSON.stringify(
        group === undefined ? ["part", part.id] : [group.kind, group.id],
      );
      if (group !== undefined && !internal.has(id))
        internal.set(id, { ...group });

      if (part.geometry?.kind === "shape" && part.geometry.basis === "proxy")
        proxyParts.push(part.id);
      const prepared: IPreparedPart | null = preparePart(part);
      if (prepared === null) {
        unbounded.push(part.id);
        continue;
      }
      const current: IPreparedPart[] | undefined = byGroup.get(id);
      if (current === undefined) byGroup.set(id, [prepared]);
      else current.push(prepared);
    }

    return Array.from(
      byGroup,
      ([id, group]: [string, IPreparedPart[]]): IGroup => {
        group.sort((a: IPreparedPart, b: IPreparedPart): number =>
          AutoMovieEngineText.compareCodeUnits(a.source.id, b.source.id),
        );
        const bounds: IAutoMovieSubjectBox = AutoMovieEngineFraming.unionSubjectBoxes(
          group.map((part: IPreparedPart): IAutoMovieSubjectBox => part.bounds),
        )!;
        return {
          id,
          bounds,
          parts: group,
          regions: refine ? undefined : null,
        };
      },
    ).sort(
      (a: IGroup, b: IGroup): number =>
        a.bounds.min.x - b.bounds.min.x ||
        AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
  }

  /*
   * Fold per-part bounds into the source's named regions for a second broad
   * phase.
   */
  function regionsOf(parts: IPreparedPart[]): IMeasureSceneCollisionRegion[] {
    const regions: Map<string, IPreparedPart[]> = new Map();
    for (const part of parts) {
      const id: string = part.source.region ?? "";
      const region: IPreparedPart[] | undefined = regions.get(id);
      if (region === undefined) regions.set(id, [part]);
      else region.push(part);
    }
    return Array.from(
      regions,
      ([id, region]: [string, IPreparedPart[]]): IMeasureSceneCollisionRegion => ({
        id,
        bounds: AutoMovieEngineFraming.unionSubjectBoxes(
          region.map((part: IPreparedPart): IAutoMovieSubjectBox => part.bounds),
        )!,
        parts: region,
      }),
    ).sort((a: IMeasureSceneCollisionRegion, b: IMeasureSceneCollisionRegion): number =>
      AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
  }

  /*
   * Apply the native query's coordinate-scale allowance before culling.
   */
  function preparePart(part: IAutoMovieSceneCollision.IPart): IPreparedPart | null {
    const source: IAutoMovieSceneCollision.IPart["geometry"] = part.geometry;
    if (
      source === null ||
      (source.kind === "shape" &&
        source.basis !== "displayed" &&
        source.basis !== "enclosing" &&
        source.basis !== "proxy")
    )
      return null;
    let bounds: IAutoMovieSubjectBox;
    try {
      bounds =
        source.kind === "envelope"
          ? source.bounds
          : physicalShapeBoundsImplementation.physicalShapeBounds(
              source.collider.pose,
              source.collider.shape,
            );
    } catch (_error) {
      return null;
    }
    if (
      bounds.min.x > bounds.max.x ||
      bounds.min.y > bounds.max.y ||
      bounds.min.z > bounds.max.z
    )
      return null;

    // The same coordinate-scale margin used by preparePhysicalGeometry before
    // its single-precision native query. Ambiguity around a limit stays visible.
    const margin: number =
      32 *
      2 ** -23 *
      Math.max(
        1,
        Math.abs(bounds.min.x),
        Math.abs(bounds.min.y),
        Math.abs(bounds.min.z),
        Math.abs(bounds.max.x),
        Math.abs(bounds.max.y),
        Math.abs(bounds.max.z),
      );
    const padded: IAutoMovieSubjectBox = {
      min: {
        x: bounds.min.x - margin,
        y: bounds.min.y - margin,
        z: bounds.min.z - margin,
      },
      max: {
        x: bounds.max.x + margin,
        y: bounds.max.y + margin,
        z: bounds.max.z + margin,
      },
    };
    return { source: part, bounds: padded, margin };
  }

  /*
   * Validate declared windows and retain the tightest active whole-part depth per
   * pair.
   */
  function activeAllowances(
    entries: readonly IAutoMovieSceneCollision.IAllowance[],
    seconds: number,
  ): Map<string, number> {
    const active: Map<string, number> = new Map();
    for (const entry of entries) {
      if (
        entry.first === entry.second ||
        entry.startSeconds >= entry.endSeconds ||
        entry.maxPenetration < 0 ||
        [entry.firstJoints, entry.secondJoints].some(
          (joints: readonly string[] | undefined): boolean =>
            joints !== undefined && joints.length === 0,
        )
      )
        throw new Error("Invalid named scene collision allowance");
      if (seconds < entry.startSeconds || seconds >= entry.endSeconds) continue;
      // A joint-scoped window covers part of a drawn surface; whole-part shapes
      // cannot attribute their contact to joints, so it never relaxes them.
      if (entry.firstJoints !== undefined || entry.secondJoints !== undefined)
        continue;
      const key: string = pairKey(entry.first, entry.second);
      const previous: number | undefined = active.get(key);
      active.set(
        key,
        previous === undefined
          ? entry.maxPenetration
          : Math.min(previous, entry.maxPenetration),
      );
    }
    return active;
  }

  /*
   * Order pairs by their stable first and second paths.
   */
  function comparePairs(
    a: { first: string; second: string },
    b: { first: string; second: string },
  ): number {
    return (
      AutoMovieEngineText.compareCodeUnits(a.first, b.first) ||
      AutoMovieEngineText.compareCodeUnits(a.second, b.second)
    );
  }

  /*
   * Encode an unordered pair without ambiguity from path punctuation.
   */
  function pairKey(first: string, second: string): string {
    return JSON.stringify(
      AutoMovieEngineText.compareCodeUnits(first, second) < 0
        ? [first, second]
        : [second, first],
    );
  }

  interface IMeasureSceneCollisionUnavailablePair {
    first: string;
    second: string;
  }

  interface IMeasureSceneCollisionCompared {
    groups: number;
    regions: number;
    parts: number;
    shapes: number;
  }

  interface IMeasureSceneCollisionPair {
    first: string;
    second: string;
  }

  /*
   * A closed, outward-rounded binary64 interval.
   */
  interface IRange {
    /*
     * Lower bound.
     */
    low: number;
    /*
     * Upper bound.
     */
    high: number;
  }

  /*
   * One bounded point at a normalized sample time.
   */
  interface IPoint {
    /*
     * Approximate point, used only to find useful candidates.
     */
    value: IAutoMovieVector3;
    /*
     * Enclosures of the actual affine point.
     */
    bounds: Record<keyof IAutoMovieVector3, IRange>;
  }

  /*
   * The two endpoint pairs at one sample of the uninterrupted affine law.
   */
  interface ISample {
    /*
     * Normalized parameter in the originally supplied interval.
     */
    at: number;
    /*
     * First capsule's axis endpoints.
     */
    first: readonly [IPoint, IPoint];
    /*
     * Second capsule's axis endpoints.
     */
    second: readonly [IPoint, IPoint];
  }

  /*
   * Sampled contact whose axis-point distance is independently bounded.
   */
  interface IWitness {
    /*
     * Rounded signed gap between the selected axis points, less both radii.
     */
    separation: number;
    /*
     * Rounded world point inside the ideal overlap, weighted by radius.
     */
    point: IAutoMovieVector3;
  }

  /*
   * A queued time cell whose endpoint geometry can serve both child cells.
   */
  interface ICell {
    /*
     * Included opening sample.
     */
    start: ISample;
    /*
     * Included closing sample.
     */
    end: ISample;
  }

  /*
   * Fixed read order for bounds and witness coordinates.
   */
  const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];

  /*
   * One private scratch cell for synchronous binary64 successor reads.
   */
  const BITS: DataView = new DataView(new ArrayBuffer(8));

  /*
   * Check the positive-radius geometry supplied by the source.
   */
  function admissible(span: IAutoMovieSweptCapsuleCollision.ISpan): boolean {
    return (
      (span.basis === "displayed" || span.basis === "proxy") && span.radius > 0
    );
  }

  /*
   * Enclose an affine read once for both endpoints of each segment.
   */
  function sample(first: IAutoMovieSweptCapsuleCollision.ISpan, second: IAutoMovieSweptCapsuleCollision.ISpan, at: number): ISample {
    return {
      at,
      first: [
        samplePoint(first.a0, first.a1, at),
        samplePoint(first.b0, first.b1, at),
      ],
      second: [
        samplePoint(second.a0, second.a1, at),
        samplePoint(second.b0, second.b1, at),
      ],
    };
  }

  /*
   * Read approximate and bounded values for a world point.
   */
  function samplePoint(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    at: number,
  ): IPoint {
    return {
      value: {
        x: blend(a.x, b.x, at),
        y: blend(a.y, b.y, at),
        z: blend(a.z, b.z, at),
      },
      bounds: {
        x: blendBounds({ low: a.x, high: a.x }, { low: b.x, high: b.x }, at),
        y: blendBounds({ low: a.y, high: a.y }, { low: b.y, high: b.y }, at),
        z: blendBounds({ low: a.z, high: a.z }, { low: b.z, high: b.z }, at),
      },
    };
  }

  /*
   * A candidate-only read with exact endpoint ownership.
   */
  function blend(a: number, b: number, at: number): number {
    return at === 0 ? a : at === 1 ? b : a * (1 - at) + b * at;
  }

  /*
   * Round every coefficient, multiplication and addition outward.
   */
  function blendBounds(a: IRange, b: IRange, at: number): IRange {
    if (at === 0) return a;
    if (at === 1) return b;
    const lo: number = Math.max(0, down(1 - at));
    const hi: number = Math.min(1, up(1 - at));
    const lowA: number = down(a.low * (a.low < 0 ? hi : lo));
    const highA: number = up(a.high * (a.high < 0 ? lo : hi));
    return {
      low: down(lowA + down(b.low * at)),
      high: up(highA + up(b.high * at)),
    };
  }

  /*
   * Accumulate an outward-rounded lower squared distance between both swept
   * boxes.
   */
  function squaredBoxGap(cell: ICell): number {
    let squared: number = 0;
    for (const axis of AXES) {
      const a: IRange = spanAxis(cell.start.first, cell.end.first, axis);
      const b: IRange = spanAxis(cell.start.second, cell.end.second, axis);
      const gap: number = Math.max(0, down(b.low - a.high), down(a.low - b.high));
      if (gap > 0) squared = Math.max(0, down(squared + down(gap * gap)));
    }
    return squared;
  }

  /*
   * Enclose the projection of a moving segment using its four corners.
   */
  function spanAxis(
    start: ISample["first"],
    end: ISample["first"],
    axis: keyof IAutoMovieVector3,
  ): IRange {
    const a: IRange = start[0].bounds[axis];
    const b: IRange = start[1].bounds[axis];
    const c: IRange = end[0].bounds[axis];
    const d: IRange = end[1].bounds[axis];
    return {
      low: Math.min(a.low, b.low, c.low, d.low),
      high: Math.max(a.high, b.high, c.high, d.high),
    };
  }

  /*
   * Verify a candidate using two genuine axis points and a distance upper bound.
   * Candidate fractions are reconstructed and clamped, so errors in the nearest
   * point search can only weaken this proof, never create a violating point.
   */
  function measureWitness(
    middle: ISample,
    nearest: IAutoMovieClosestSegmentPoints,
    lower: number,
    radius: number,
    weight: number,
  ): IWitness | null {
    if (lower <= 0) return null;
    const a: number = along(middle.first, nearest.pointA);
    const b: number = along(middle.second, nearest.pointB);
    let squared: number = 0;
    for (const axis of AXES) {
      const x: IRange = blendBounds(
        middle.first[0].bounds[axis],
        middle.first[1].bounds[axis],
        a,
      );
      const y: IRange = blendBounds(
        middle.second[0].bounds[axis],
        middle.second[1].bounds[axis],
        b,
      );
      const gap: number = Math.max(up(x.high - y.low), up(y.high - x.low));
      squared = up(squared + up(gap * gap));
    }
    if (squared >= down(lower * lower)) return null;
    const first: IAutoMovieVector3 = pointAlong(middle.first, a);
    const second: IAutoMovieVector3 = pointAlong(middle.second, b);
    return {
      separation:
        Math.hypot(first.x - second.x, first.y - second.y, first.z - second.z) -
        radius,
      point: {
        x: blend(first.x, second.x, weight),
        y: blend(first.y, second.y, weight),
        z: blend(first.z, second.z, weight),
      },
    };
  }

  /*
   * Read the rounded position of the same axis point whose distance was bounded.
   */
  function pointAlong(segment: ISample["first"], at: number): IAutoMovieVector3 {
    const [first, second]: [IAutoMovieVector3, IAutoMovieVector3] = [
      segment[0].value,
      segment[1].value,
    ];
    return {
      x: blend(first.x, second.x, at),
      y: blend(first.y, second.y, at),
      z: blend(first.z, second.z, at),
    };
  }

  /*
   * Recover a candidate fraction from the widest represented component.
   */
  function along(segment: ISample["first"], point: IAutoMovieVector3): number {
    let width: number = 0;
    let chosen: keyof IAutoMovieVector3 = "x";
    for (const axis of AXES) {
      const span: number = segment[1].value[axis] - segment[0].value[axis];
      if (Math.abs(span) > Math.abs(width)) {
        width = span;
        chosen = axis;
      }
    }
    if (width === 0) return 0;
    const fraction: number = (point[chosen] - segment[0].value[chosen]) / width;
    return Math.max(0, Math.min(1, fraction));
  }

  /*
   * Return the next larger binary64 value, including at zero and overflow.
   * Not `adjacentFloat64`: interval bounds keep Infinity as a sentinel and round
   * outward into it, where the shared finite stepper throws.
   */
  function up(value: number): number {
    if (value === Infinity) return value;
    if (value === 0) return Number.MIN_VALUE;
    BITS.setFloat64(0, value);
    const bits: bigint = BITS.getBigUint64(0);
    BITS.setBigUint64(0, value > 0 ? bits + 1n : bits - 1n);
    return BITS.getFloat64(0);
  }

  /*
   * Return the previous binary64 value by reversing order through negation.
   */
  function down(value: number): number {
    return -up(-value);
  }

  /*
   * The optional dimensions of an affordance, each a positive length in metres,
   * angle in degrees or load in newtons when present.
   */
  const DIMENSIONS: readonly (
    | "aperture"
    | "depth"
    | "back"
    | "length"
    | "width"
    | "height"
    | "radius"
    | "load"
    | "travel"
    | "reverse"
  )[] = [
    "aperture",
    "depth",
    "back",
    "length",
    "width",
    "height",
    "radius",
    "load",
    "travel",
    "reverse",
  ];

  /*
   * How far past its rectangle an outline point may lie, metres: the rounding of
   * a corner computed from a circumradius.
   */
  const OUTLINE_TOLERANCE: number = 1e-9;

  /*
   * Admit a surface's drawable outline: on a sized `surface`, at least three
   * XZ points inside its rectangle, positive area, and no two non-adjacent
   * edges meeting.
   */
  function validateOutline(
    affordance: IAutoMovieAffordance,
    outline: IAutoMovieVector3[],
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    if (
      affordance.kind !== "surface" ||
      affordance.width === undefined ||
      affordance.depth === undefined
    ) {
      collector.push(
        "type",
        path,
        "only a `surface` with a width and depth carries an outline",
        outline,
      );
      return;
    }
    if (outline.length < 3) {
      collector.push(
        "type",
        path,
        `an outline needs at least 3 points, but had ${outline.length}`,
        outline.length,
      );
      return;
    }
    const halfWidth: number = affordance.width / 2;
    const halfDepth: number = affordance.depth / 2;
    let inside: boolean = true;
    outline.forEach((point: IAutoMovieVector3, i: number): void => {
      for (const [axis, half] of [
        ["x", halfWidth],
        ["z", halfDepth],
      ] as const)
        if (Math.abs(point[axis]) > half + OUTLINE_TOLERANCE) {
          inside = false;
          collector.push(
            "range",
            `${path}[${i}].${axis}`,
            `an outline ${axis} must be within ±${half} m of the frame, but was ${point[axis]}`,
            point[axis],
          );
        }
    });
    if (!inside) return;
    const n: number = outline.length;
    let twiceArea: number = 0;
    for (let i: number = 0; i < n; ++i) {
      const a: IAutoMovieVector3 = outline[i]!;
      const b: IAutoMovieVector3 = outline[(i + 1) % n]!;
      twiceArea += a.x * b.z - b.x * a.z;
    }
    if (twiceArea === 0) {
      collector.push("type", path, "an outline encloses no area", outline);
      return;
    }
    for (let i: number = 0; i < n; ++i)
      for (let j: number = i + 2; j < n; ++j) {
        if (i === 0 && j === n - 1) continue;
        if (
          segmentsMeet(
            outline[i]!,
            outline[i + 1]!,
            outline[j]!,
            outline[(j + 1) % n]!,
          )
        ) {
          collector.push(
            "type",
            path,
            `an outline must be simple, but its edges ${i} and ${j} meet`,
            outline,
          );
          return;
        }
      }
  }

  /*
   * Whether the closed XZ segments `ab` and `cd` share a point.
   */
  function segmentsMeet(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ): boolean {
    function side(
      p: IAutoMovieVector3,
      q: IAutoMovieVector3,
      r: IAutoMovieVector3,
    ): number {
      return Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
    }
    function within(
      p: IAutoMovieVector3,
      q: IAutoMovieVector3,
      r: IAutoMovieVector3,
    ): boolean {
      return (
        Math.min(p.x, q.x) <= r.x &&
        r.x <= Math.max(p.x, q.x) &&
        Math.min(p.z, q.z) <= r.z &&
        r.z <= Math.max(p.z, q.z)
      );
    }
    const d1: number = side(c, d, a);
    const d2: number = side(c, d, b);
    const d3: number = side(a, b, c);
    const d4: number = side(a, b, d);
    if (d1 * d2 < 0 && d3 * d4 < 0) return true;
    return (
      (d1 === 0 && within(c, d, a)) ||
      (d2 === 0 && within(c, d, b)) ||
      (d3 === 0 && within(a, b, c)) ||
      (d4 === 0 && within(a, b, d))
    );
  }

  interface IValidateFormationMotionsLattice {
    ranks: number;
    files: number;
  }

  /*
   * The kinds whose travel moves parts and riding affordances.
   */

  /*
   * Admit one follower's coupling, its invertibility when requested, and its
   * acyclic follows chain.
   * Parameter follower: The affordance that declares `follows`.
   * Parameter byId: The model's affordances by id.
   * Parameter fp: The path of its `follows`.
   * Parameter collector: The caller's collector.
   */
  function admitFollows(
    follower: IAutoMovieAffordance,
    byId: ReadonlyMap<string, IAutoMovieAffordance>,
    fp: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const follows: IAutoMovieAffordanceCoupling = follower.follows!;
    if (!AutoMovieEngineAffordanceArticulation.KINDS.has(follower.kind)) {
      collector.push(
        "type",
        fp,
        `a "${follower.kind}" affordance does not travel and cannot follow another`,
        follows,
      );
      return;
    }
    const leader: IAutoMovieAffordance | undefined = byId.get(follows.id);
    if (
      leader === undefined ||
      follows.id === follower.id ||
      !AutoMovieEngineAffordanceArticulation.KINDS.has(leader.kind)
    ) {
      collector.push(
        "type",
        `${fp}.id`,
        `follows "${follows.id}" does not resolve to another articulation of the model`,
        follows.id,
      );
      return;
    }

    // One rule, with a table's leader travels rising over the leader's whole range.
    const lead: IAdmitFollowsLead = affordanceTravelRange(leader);
    const own: IAdmitFollowsOwn = affordanceTravelRange(follower);
    if (
      follows.reversible === true &&
      affordanceLeadingTravel(follows, follows.table?.[0]?.follower ?? 0) === null
    )
      collector.push(
        "range",
        `${fp}.reversible`,
        "a reversible coupling needs a nonzero ratio or strictly monotone table outputs",
        follows,
      );
    const outputs: number[] = [];
    if (follows.type === "ratio") {
      // A ratio on an endless leader gives an endless travel unless it is zero.
      if (lead.minimum === null || lead.maximum === null) {
        if (follows.ratio !== 0 && (own.minimum !== null || own.maximum !== null))
          collector.push(
            "range",
            `${fp}.ratio`,
            `"${leader.id}" turns without limit, so a ratio of ${follows.ratio} drives "${follower.id}" past its range`,
            follows.ratio,
          );
        if (follows.ratio === 0) outputs.push(0);
      } else {
        const first: number = follows.ratio * lead.minimum;
        const last: number = follows.ratio * lead.maximum;
        if (Math.abs(first) === Infinity || Math.abs(last) === Infinity)
          collector.push(
            "range",
            `${fp}.ratio`,
            `a ratio of ${follows.ratio} cannot drive "${follower.id}" across "${leader.id}"'s range without overflowing binary64`,
            follows.ratio,
          );
        else outputs.push(first, last);
      }
    } else {
      const table: IAutoMovieAffordanceCoupling.IPoint[] = follows.table;
      let ordered: boolean = table.length >= 2;
      table.forEach(
        (
          { leader: input }: IAutoMovieAffordanceCoupling.IPoint,
          k: number,
        ): void => {
          if (k > 0 && input <= table[k - 1]!.leader) {
            ordered = false;
            collector.push(
              "range",
              `${fp}.table[${k}].leader`,
              `a follows table's leader travels must strictly increase, but ${input} follows ${table[k - 1]!.leader}`,
              input,
            );
          }
        },
      );
      if (!ordered) {
        if (table.length < 2)
          collector.push(
            "range",
            `${fp}.table`,
            `a follows table needs at least two rows, but had ${table.length}`,
            table.length,
          );
        return;
      }
      if (
        lead.minimum === null ||
        lead.maximum === null ||
        table[0]!.leader > lead.minimum ||
        table[table.length - 1]!.leader < lead.maximum
      ) {
        collector.push(
          "range",
          `${fp}.table`,
          `a follows table runs from ${table[0]!.leader} to ${table[table.length - 1]!.leader}, short of "${leader.id}"'s range ${lead.minimum ?? "unbounded"} to ${lead.maximum ?? "unbounded"}`,
          table,
        );
        return;
      }

      // Linear between rows, so the travels it gives are extreme at rows inside the leader's range or at the range's ends.
      outputs.push(
        affordanceFollowedTravel(follows, lead.minimum),
        affordanceFollowedTravel(follows, lead.maximum),
      );
      for (const { leader: input, follower: output } of table)
        if (input > lead.minimum && input < lead.maximum) outputs.push(output);
    }
    for (const output of outputs)
      if (
        (own.minimum !== null && output < own.minimum) ||
        (own.maximum !== null && output > own.maximum)
      ) {
        collector.push(
          "range",
          fp,
          `follows "${leader.id}" drives "${follower.id}" to ${output}, outside its range ${own.minimum ?? "unbounded"} to ${own.maximum ?? "unbounded"}`,
          output,
        );
        break;
      }

    // Travel dependencies form their own DAG; spatial parentage is checked above.
    const seen: Set<string> = new Set();
    const stack: IAutoMovieAffordance[] = [leader];
    while (stack.length > 0) {
      const at: IAutoMovieAffordance = stack.pop()!;
      if (at.id === follower.id) {
        collector.push(
          "type",
          `${fp}.id`,
          `the follows chain from "${follower.id}" returns to itself`,
          follows.id,
        );
        return;
      }
      if (seen.has(at.id)) continue;
      seen.add(at.id);
      for (const next of [at.follows?.id]) {
        const found: IAutoMovieAffordance | undefined =
          next === undefined ? undefined : byId.get(next);
        if (found !== undefined) stack.push(found);
      }
    }
  }

  interface IAdmitFollowsLead {
    minimum: number | null;
    maximum: number | null;
  }

  interface IAdmitFollowsOwn {
    minimum: number | null;
    maximum: number | null;
  }

  /*
   * Target travel resolution in metres, subject to the capped step count and cue
   * reach/easing estimation limits.
   */
  const FORMATION_GROUND_SAMPLE_METRES: number = 0.5;

  /*
   * Sixteen fixed XZ directions choose actual support members; unsampled
   * members/extrema can still leave the ground.
   */
  const FORMATION_GROUND_SUPPORT_DIRECTIONS: number = 16;

  /*
   * Pair a zero-based slot with its designed world-space point.
   *
   * Slot identity lets sparse exceptions/removal carry the same member through
   * runtime placement.
   *
   * This sampled point is not a body envelope or all-member ground certificate.
   *
   * Slot and rest-world-point meanings are documented.
   *
   * Each row has constant scalar/point fields and selected population drives
   * storage.
   *
   * Directional selection shares one row per slot across its16 support
   * directions.
   *
   * Rows belong to the one validation that measured them.
   */
  interface IFormationGroundMember {
    /*
     * Zero-based slot this point belongs to.
     */
    slot: number;

    /*
     * Designed world-space position of that slot at rest.
     */
    point: IAutoMovieVector3;
  }

  /*
   * Scan slots and keep the actual maximizing member in each of16 XZ support
   * directions, deduplicating shared maxima.
   *
   * Measured members replace box corners that may not belong to the formation.
   *
   * Only sampled directional extrema are checked.
   *
   * Returned rows pair slot identity with designed world points.
   *
   * N slots times16 fixed directions cost O(N), returning at most16 distinct
   * members.
   *
   * Each call measures the placement afresh; no row outlives the call.
   */
  function formationGroundMembers(
    formation: IAutoMovieFormationPlacement,
  ): IFormationGroundMember[] {
    const looks: IFormationGroundMembersLook[] = Array.from(
      { length: FORMATION_GROUND_SUPPORT_DIRECTIONS },
      (_: unknown, index: number): { x: number; z: number } => {
        const radians: number =
          (2 * Math.PI * index) / FORMATION_GROUND_SUPPORT_DIRECTIONS;
        return { x: Math.cos(radians), z: Math.sin(radians) };
      },
    );
    const furthest: number[] = looks.map((): number => Number.NEGATIVE_INFINITY);
    const outermost: (IFormationGroundMember | null)[] = looks.map(
      (): IFormationGroundMember | null => null,
    );
    // One record per slot rather than per direction, so a formation of a hundred
    // thousand members is asked for each of them once. A member outermost in
    // several directions is the same object in each, which is what the set below
    // dedupes on.
    for (let slot: number = 0; slot < formation.count; ++slot) {
      const member: IFormationGroundMembersMember = {
        slot,
        point: AutoMovieEnginePopulationFormation.formationSlotPosition(formation, slot),
      };
      for (let index: number = 0; index < looks.length; ++index) {
        const look: IFormationGroundMembersLookShape = looks[index]!;
        const reach: number = member.point.x * look.x + member.point.z * look.z;
        if (reach <= furthest[index]!) continue;
        furthest[index] = reach;
        outermost[index] = member;
      }
    }
    // A type predicate rather than a plain test: `filter` does not narrow on
    // its own, so the null the loop starts from would travel into every
    // consumer of a member's slot.
    const members: IFormationGroundMember[] = [
      ...new Set(
        outermost.filter(
          (
            member: IFormationGroundMember | null,
          ): member is IFormationGroundMember => member !== null,
        ),
      ),
    ];
    return members;
  }

  /*
   * Maximum subdivided steps per cue; endpoint-inclusive output has at most 361
   * times and the cap coarsens resolution.
   */
  const FORMATION_GROUND_SAMPLE_LIMIT: number = 360;

  /*
   * Estimate translation, turn, spacing and reform reach, then choose
   * endpoint-inclusive even-time samples with0.5m target and360-step cap.
   *
   * Cue-aware reach gives the gate a physical sampling policy rather than
   * endpoints alone.
   *
   * The cap coarsens resolution, step easing jumps and sequential layout
   * reach/radius assumptions limit a universal spacing guarantee.
   *
   * Inputs are metre radius/reform reach and a cue's second interval; output is a
   * fresh time array.
   *
   * At most361 times are generated per cue; scalar reach arithmetic is
   * fixed-size.
   *
   * The ground coordinator reuses selected member geometry and passes measured
   * reform reach.
   *
   * The caller owns the bounded time array; no cue or sampling session is
   * retained.
   */
  function formationGroundSampleTimes(
    cue: IAutoMovieFormationMotion,
    radius: number,
    reformReach: number,
  ): number[] {
    // How many times its design reach a spacing change ever holds a member out
    // at, so the arc a turn sweeps it through is measured at the radius it really
    // turns on. Read as a magnitude: a negative scale mirrors a unit rather than
    // shrinking it past nothing, and a mirrored member travels just as far.
    const spread: number = Math.max(
      Math.abs(cue.from.spacingScale.lateral),
      Math.abs(cue.to.spacingScale.lateral),
      Math.abs(cue.from.spacingScale.depth),
      Math.abs(cue.to.spacingScale.depth),
    );
    const reach: number =
      Math.hypot(
        cue.to.translation.x - cue.from.translation.x,
        cue.to.translation.z - cue.from.translation.z,
      ) +
      ((Math.abs(cue.to.facingOffsetDeg - cue.from.facingOffsetDeg) * Math.PI) /
        180) *
        radius *
        spread +
      Math.max(
        Math.abs(cue.to.spacingScale.lateral - cue.from.spacingScale.lateral),
        Math.abs(cue.to.spacingScale.depth - cue.from.spacingScale.depth),
      ) *
        radius +
      // A re-form moves members without moving the unit, so none of the terms
      // above sees it: a crowd changing shape in place has zero translation,
      // zero turn and unit spacing, and would be sampled at its two ends only.
      // The ground between two arrangements is exactly what an author cannot see
      // from either of them.
      reformReach;
    const steps: number = Math.min(
      FORMATION_GROUND_SAMPLE_LIMIT,
      Math.ceil((2 * reach) / FORMATION_GROUND_SAMPLE_METRES),
    );
    const span: number = cue.end - cue.start;
    return [
      cue.start,
      ...Array.from(
        { length: Math.max(0, steps - 1) },
        (_: unknown, index: number): number =>
          cue.start + (span * (index + 1)) / steps,
      ),
      cue.end,
    ];
  }

  /*
   * Estimate a member's XZ offset displacement and sample its interval at the
   * same capped physical resolution.
   *
   * Member-only turns do not move the point this gate measures.
   *
   * Only endpoint displacement is modeled; the360-step cap and point proxy leave
   * sub-sample/body-envelope gaps.
   *
   * Cue seconds/metre offsets and endpoint-inclusive output are stated.
   *
   * At most361 time scalars are generated per member cue.
   *
   * The helper shares ground sampling constants/policy, not cached mutable cue
   * values.
   *
   * Only a fresh bounded array escapes; no member handle or task remains.
   */
  function formationSlotGroundSampleTimes(
    cue: IAutoMovieFormationSlotMotion,
  ): number[] {
    const reach: number = Math.hypot(
      cue.to.offset.x - cue.from.offset.x,
      cue.to.offset.z - cue.from.offset.z,
    );
    const steps: number = Math.min(
      FORMATION_GROUND_SAMPLE_LIMIT,
      Math.ceil((2 * reach) / FORMATION_GROUND_SAMPLE_METRES),
    );
    const span: number = cue.end - cue.start;
    return [
      cue.start,
      ...Array.from(
        { length: Math.max(0, steps - 1) },
        (_: unknown, index: number): number =>
          cue.start + (span * (index + 1)) / steps,
      ),
      cue.end,
    ];
  }

  /*
   * Absolute one-millimetre sinking policy; smaller discrepancies are not
   * reported by this gate.
   */
  const FORMATION_GROUND_SINK_TOLERANCE_METRES: number = 1e-3;

  /*
   * Query heightAt and return a void or a sink beyond1mm, otherwise null.
   *
   * The height owner decides authored support and this helper owns the sinking
   * policy.
   *
   * Standing above support is allowed; a scalar query does not prove whole-body
   * contact.
   *
   * Carried null means void and a numeric carried height identifies sinking.
   *
   * Cost follows heightAt's surface/ring/lattice queries; local arithmetic is
   * constant.
   *
   * All measured members share the canonical height query rather than another
   * polygon classifier.
   *
   * Only a small fault description returns; space and point references are not
   * retained.
   */
  function formationGroundEscape(
    space: IAutoMovieSpace,
    place: IAutoMovieVector3,
  ): IFormationGroundEscapeResult | null {
    const carried: number | null = heightAt(space, place.x, place.z);
    if (carried === null) return { carried: null };
    return place.y < carried - FORMATION_GROUND_SINK_TOLERANCE_METRES
      ? { carried }
      : null;
  }

  interface IValidateFormationGroundEscape {
    time: number | null;
    place: IAutoMovieVector3;
    carried: number | null;
  }

  interface IValidateFormationGroundOff {
    carried: number | null;
  }

  interface IFormationGroundMembersLook {
    x: number;
    z: number;
  }

  interface IFormationGroundMembersMember {
    slot: number;
    point: IAutoMovieVector3;
  }

  interface IFormationGroundEscapeResult {
    carried: number | null;
  }

  interface IValidateFormationGroundOffShape {
    carried: number | null;
  }

  interface IFormationGroundMembersLookShape {
    x: number;
    z: number;
  }

  /*
   * Measure the first 4096 slots per unit; members beyond that prefix can overlap
   * without being sampled.
   */
  const FORMATION_OVERLAP_MEMBER_LIMIT: number = 4096;

  /*
   * Interior sample budget of 16; every authored endpoint remains even when
   * endpoint count exceeds the budget.
   */
  const FORMATION_OVERLAP_SAMPLE_LIMIT: number = 16;

  /*
   * Describe one staged unit with source order, borrowed placement, selected
   * members and every tier's columns.
   *
   * The row joins spatial placement to tier-aware clearance without a second
   * runtime model.
   *
   * Member and column inventories are sampled proxies, not native geometry.
   *
   * Order index, rest points and tier column meanings are documented.
   *
   * Population depends on at most4096 members and authored tier/column counts.
   *
   * One unit row is shared by all its placements within the overlap call.
   *
   * The validation owns wrappers while placement/model owners retain borrowed
   * source data.
   */
  interface IValidateAutoMovieFormationOverlapFormationOverlapUnit {
    /*
     * Position in the shot's own order, which is the order refusals come in.
     */
    index: number;

    /*
     * The staged unit itself.
     */
    formation: IAutoMovieFormationPlacement & {
      lod: ReadonlyArray<{ runtimeModel: string }>;
    };

    /*
     * Where each measured member stands at rest, with the slot it is.
     */
    members: ReadonlyArray<IValidateAutoMovieFormationOverlapFormationOverlapUnitMember>;

    /*
     * Columns of every runtime one of its members may be drawn as.
     */
    tiers: ReadonlyArray<readonly IAutoMovieModelColumn[]>;
  }

  interface IValidateAutoMovieFormationOverlapFormationOverlapUnitMember {
    slot: number;
    point: IAutoMovieVector3;
  }

  /*
   * Pair one sampled member world point with its unit and slot identity.
   *
   * The row lets the grid recover the same tier-aware unit pair.
   *
   * It represents one time sample rather than a swept collision trajectory.
   *
   * World-point, unit and zero-based slot meanings are stated.
   *
   * Each placed member adds one fixed wrapper plus a point.
   *
   * Grid neighbor comparisons reuse the same placement row.
   *
   * Per-time grid/row owners release it after that sample, with no native body
   * retained.
   */
  interface IFormationOverlapPlacement {
    /*
     * Unit this member stands in.
     */
    unit: IValidateAutoMovieFormationOverlapFormationOverlapUnit;

    /*
     * Zero-based slot it is.
     */
    slot: number;

    /*
     * Where it stands at the sampled time.
     */
    point: IAutoMovieVector3;
  }

  /*
   * Enumerate the first min(count,4096) designed slot points.
   *
   * This caps crowd placement work while preserving slot identities.
   *
   * Counts beyond4096 are sampled incompletely.
   *
   * The returned rows describe rest points, not current cue-transformed
   * positions.
   *
   * At most4096 slot queries/rows are produced per fresh identity.
   *
   * Rows belong to the one validation that enumerated them.
   */
  function formationOverlapMembers(
    formation: IAutoMovieFormationPlacement,
  ): ReadonlyArray<IFormationOverlapMembersResultItem> {
    const members: IFormationOverlapMembersMember[] = Array.from(
      { length: Math.min(formation.count, FORMATION_OVERLAP_MEMBER_LIMIT) },
      (_: unknown, slot: number): { slot: number; point: IAutoMovieVector3 } => ({
        slot,
        point: AutoMovieEnginePopulationFormation.formationSlotPosition(formation, slot),
      }),
    );
    return members;
  }

  /*
   * Keep zero and every cue endpoint, then distribute remaining16-sample budget
   * evenly among gaps.
   *
   * Authored endpoints retain precedence over interior density.
   *
   * More than16 distinct endpoints exceed the nominal budget; brief interior
   * overlaps can be missed.
   *
   * Sorted unique seconds and endpoint preservation are documented.
   *
   * E endpoints cost O(E log E) sorting, with at most the endpoint population
   * plus budgeted interiors.
   *
   * One set deduplicates unit/member cue endpoints within the request.
   *
   * Only a fresh scalar array escapes; no cue history or playback task is
   * retained.
   */
  function formationOverlapSampleTimes(
    cues: readonly IAutoMovieFormationMotion[],
    slotCues: readonly IAutoMovieFormationSlotMotion[],
  ): number[] {
    const ends: number[] = [
      ...new Set([
        0,
        ...cues.flatMap((cue: IAutoMovieFormationMotion): number[] => [
          cue.start,
          cue.end,
        ]),
        ...slotCues.flatMap((cue: IAutoMovieFormationSlotMotion): number[] => [
          cue.start,
          cue.end,
        ]),
      ]),
    ].sort((left: number, right: number): number => left - right);
    const gaps: number = Math.max(1, ends.length - 1);
    const inside: number = Math.max(
      0,
      Math.floor((FORMATION_OVERLAP_SAMPLE_LIMIT - ends.length) / gaps),
    );
    return [
      ...new Set(
        ends.flatMap((time: number, index: number): number[] => {
          const next: number = ends[index + 1];
          return next === undefined
            ? [time]
            : [
                time,
                ...Array.from(
                  { length: inside },
                  (_: unknown, step: number): number =>
                    time + ((next - time) * (step + 1)) / (inside + 1),
                ),
              ];
        }),
      ),
    ];
  }

  /*
   * For every LOD tier pair, find the widest radius sum whose vertical intervals
   * strictly overlap, then take the tier-pair minimum.
   *
   * Clearance must hold regardless of selected runtime tier, with vertical lift
   * applied to the right columns.
   *
   * No overlapping columns yield zero; validity relies on the column owner's
   * occupied-solid meaning.
   *
   * Vertical lift and returned horizontal clearance use model/world metres.
   *
   * All tier pairs and their column pairs are traversed, O(sum Lc*Rc), without
   * mesh vertex reads.
   *
   * Tier arrays are shared by candidate comparisons, but the coordinator
   * recomputes clearance rather than retaining a pair/lift cache.
   *
   * Only a scalar returns; tier arrays are borrowed and no collision world is
   * retained.
   */
  function formationOverlapClearance(
    left: IValidateAutoMovieFormationOverlapFormationOverlapUnit,
    right: IValidateAutoMovieFormationOverlapFormationOverlapUnit,
    lift: number,
  ): number {
    let least: number = Number.POSITIVE_INFINITY;
    for (const near of left.tiers)
      for (const far of right.tiers) {
        let widest: number = 0;
        for (const one of near)
          for (const other of far)
            if (
              Math.max(one.bottom, other.bottom + lift) <
                Math.min(one.top, other.top + lift) &&
              one.radius + other.radius > widest
            )
              widest = one.radius + other.radius;
        least = Math.min(least, widest);
      }
    return least;
  }

  interface IValidateFormationOverlapFoundEntry {
    time: number;
    left: IFormationOverlapPlacement;
    right: IFormationOverlapPlacement;
    apart: number;
    clearance: number;
  }

  interface IFormationOverlapMembersResultItem {
    slot: number;
    point: IAutoMovieVector3;
  }

  interface IFormationOverlapMembersMember {
    slot: number;
    point: IAutoMovieVector3;
  }

  /*
   * Members one shot may single out of its crowds, in total.
   *
   * The channel's whole promise is that a crowd of a hundred thousand does not
   * pay for the three members something happens to, and a promise nothing
   * enforces is a comment. Past this the answer is the other mechanism: a member
   * that needs a shot's full attention is promoted to a named actor, which exists
   * and is capped for the same reason. This is the cheaper thing and must not
   * become that.
   */
  const FORMATION_SLOT_EXCEPTION_LIMIT: number = 1_024;

  /*
   * A segment's signed width, measured at half scale when subtraction overflows.
   */
  function usableSpan(from: number, to: number): number {
    const width: number = to - from;
    return Math.abs(width) !== Infinity ? width : to * 0.5 - from * 0.5;
  }

  /*
   * Refuse values outside the legal domain's forward image, recover its exact
   * bounds, or leave an interior request to inversion.
   */
  function endpoint(
    follows: IAutoMovieAffordanceCoupling,
    follower: number,
    domain: IEndpointDomain,
    direction: number,
  ): number | null | undefined {
    for (const [bound, sign] of [
      [domain.minimum, -1],
      [domain.maximum, 1],
    ] as const) {
      if (bound === null) continue;
      const image: number = affordanceFollowedTravel(follows, bound);
      // A bound whose forward image overflowed binary64 cannot bracket a request.
      if (Math.abs(image) === Infinity) return null;
      if (direction * sign * (follower - image) > 0) return null;
      if (follower === image) return bound;
    }
    return undefined;
  }

  interface IEndpointDomain {
    minimum: number | null;
    maximum: number | null;
  }

  /*
   * The kinds that may move the other way from rest by their `reverse`.
   */
  const REVERSIBLE: ReadonlySet<IAutoMovieAffordance["kind"]> = new Set([
    "hinge",
    "knob",
    "slider",
  ]);

  /*
   * Fixed relative weights for the proximal-joint mass approximation, normalized
   * over resolved bones; minor bones use the 0.2 fallback.
   */
  const SEGMENT_MASS_FRACTION: Partial<Record<AutoMovieHumanoidBone, number>> = {
    hips: 14.2,
    spine: 13.9,
    chest: 15.6,
    upperChest: 6.0,
    neck: 1.1,
    head: 7.0,
    leftUpperArm: 2.8,
    rightUpperArm: 2.8,
    leftLowerArm: 1.6,
    rightLowerArm: 1.6,
    leftHand: 0.6,
    rightHand: 0.6,
    leftUpperLeg: 10.0,
    rightUpperLeg: 10.0,
    leftLowerLeg: 4.65,
    rightLowerLeg: 4.65,
    leftFoot: 1.45,
    rightFoot: 1.45,
  };

  /*
   * Mass fraction for a minor bone the table omits (clavicle, toe, eye, finger).
   */
  const DEFAULT_SEGMENT_MASS_FRACTION: number = 0.2;

  const CENTER_BONE_EXPECTED: string =
    "center bone must exist in the target skeleton";

  const CENTER_BONE_REACHABLE: string =
    "center bone is declared but not reachable from a root bone via forward kinematics";

  const MARGIN_EXPECTED: string = "margin must be >= 0";

  const SUPPORT_BONES_EXPECTED: string =
    "supportBones must contain at least one contact bone";

  const SUPPORT_BONE_EXPECTED: string =
    "support bone must exist in the target skeleton";

  const SUPPORT_BONE_REACHABLE: string =
    "support bone is declared but not reachable from a root bone via forward kinematics";

  /*
   * Compute a weighted mean of resolved joint world positions using the fixed
   * segment table and0.2 fallback.
   *
   * One pass accumulates mass and XYZ without an intermediate segment array.
   *
   * This proximal-joint approximation is not a measured anatomical mass
   * distribution; positive resolved mass is a sampling premise.
   *
   * Output is a model/world-unit point and omitted table bones use the fixed
   * fallback.
   *
   * R resolved bones cost O(R) arithmetic and constant accumulators.
   *
   * Table weights are shared, but positions/mass sums are recomputed for each
   * sampled pose.
   *
   * Only a fresh point returns; resolved maps and source rig are not retained.
   */
  function weightedCenterOfMass(
    resolved: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>,
  ): IAutoMovieVector3 {
    let mass: number = 0;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const [bone, position] of resolved) {
      const weight: number =
        SEGMENT_MASS_FRACTION[bone] ?? DEFAULT_SEGMENT_MASS_FRACTION;
      mass += weight;
      x += weight * position.x;
      y += weight * position.y;
      z += weight * position.z;
    }
    return { x: x / mass, y: y / mass, z: z / mass };
  }

  /*
   * The optional display label uses exactly three eight-bit sRGB channels.
   */
  const HEX_COLOR_PATTERN: RegExp = /^#[0-9A-Fa-f]{6}$/;

  interface IValidateFilmContinuitySnapshot {
    end: IAutoMovieBeatEndState;
    opening: IAutoMovieBeatEndState;
  }

  const DEFAULT_MAX_HORIZONTAL_SPEED: number = 0.02;

  /*
   * Use windowSampleTimes to sample motion/FK and select the admitted contact
   * bone's world position.
   *
   * Clock and rig resolution stay with their canonical owners.
   *
   * Caller reachability/rate/window admission is required before the non-null
   * resolved lookup.
   *
   * Output pairs second timestamps with borrowed resolved world-position records.
   *
   * T times pay motion/FK and one resolved-bone find, returning O(T) sample rows.
   *
   * One supplied topology is reused through all window samples.
   *
   * The caller owns sample wrappers/points; no sampling task or native rig
   * remains.
   */
  function sampleWindow(
    motion: IAutoMovieMotion,
    skeleton: IAutoMovieSkeleton,
    contact: IAutoMovieFootContactWindow,
    sampleRate: number,
    jointAxes:
      | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
      | undefined,
    restFrames:
      | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
      | undefined,
    topology: IAutoMovieSkeletonTopology,
  ): Array<ISampleWindowResultItem> {
    return AutoMovieEngineMotionSampling.windowSampleTimes(contact.start, contact.end, sampleRate).map(
      (time: number): { time: number; position: IAutoMovieVector3 } => {
        const resolved: IAutoMovieResolvedBone | undefined =
          AutoMovieEngineKinematics.resolvePose(
            AutoMovieEngineMotionSampling.samplePose(motion, time),
            skeleton,
            jointAxes,
            restFrames,
            topology,
          ).find(
            (bone: IAutoMovieResolvedBone): boolean => bone.bone === contact.bone,
          );
        return { time, position: resolved!.worldPosition };
      },
    );
  }

  /*
   * Divide XZ displacement magnitude by the two samples' elapsed seconds.
   *
   * This measures horizontal skating without treating vertical motion as a slide.
   *
   * Strictly increasing sample times are required; this helper does not guard
   * zero dt.
   *
   * Output is model/world units per second.
   *
   * One hypot and fixed subtraction/division take constant work.
   *
   * Adjacent contact samples share stored FK points rather than resolving again.
   *
   * Only a speed scalar returns; sample rows are not retained.
   */
  function horizontalSpeed(
    previous: IHorizontalSpeedPrevious,
    current: IHorizontalSpeedCurrent,
  ): number {
    const dx: number = current.position.x - previous.position.x;
    const dz: number = current.position.z - previous.position.z;
    return Math.hypot(dx, dz) / (current.time - previous.time);
  }

  interface IValidateFootSkateSample {
    time: number;
    position: IAutoMovieVector3;
  }

  interface IValidateFootSkatePrevious {
    time: number;
    position: IAutoMovieVector3;
  }

  interface IValidateFootSkateCurrent {
    time: number;
    position: IAutoMovieVector3;
  }

  interface ISampleWindowResultItem {
    time: number;
    position: IAutoMovieVector3;
  }

  interface IHorizontalSpeedPrevious {
    time: number;
    position: IAutoMovieVector3;
  }

  interface IHorizontalSpeedCurrent {
    time: number;
    position: IAutoMovieVector3;
  }

  const DEFAULT_FOOT_BONES: readonly ["leftFoot", "rightFoot"] = [
    "leftFoot",
    "rightFoot",
  ] as const;

  /*
   * Carry an endpoint's surface height, admitted ground threshold and signed
   * depth.
   *
   * One row keeps the deepest capsule endpoint's actual and expected heights
   * together.
   *
   * This is endpoint sampling, not a continuous curved-heightfield solution.
   *
   * All three fields use model/world metres; positive depth means below
   * threshold.
   *
   * A capsule endpoint creates one fixed scalar record.
   *
   * The endpoint reduction keeps the currently deepest row for reporting.
   *
   * Rows live only inside one sampled capsule reduction and no body resource is
   * retained.
   */
  interface IValidateGroundContactPenetration {
    surfaceY: number;
    minY: number;
    depth: number;
  }

  const CONSTRAINT_AXES: readonly ["flexion", "abduction", "twist"] = [
    "flexion",
    "abduction",
    "twist",
  ] as const;

  /*
   * A continuous half-angle cosine reaches its extrema at endpoints or angles
   * congruent to 0/360 modulo 720 degrees; one representative of each interior
   * extremum suffices.
   *
   * The helper owns fixed feasibility candidates while swingConeAngle remains the
   * angular metric owner.
   *
   * Null means an immobile zero axis; invalid bounds return null without invented
   * angles, and very large degree arithmetic retains binary64 phase limitations.
   *
   * Degree input, immobile-axis meaning, endpoint inclusion and malformed refusal
   * are stated.
   *
   * Fixed ceil/comparison arithmetic produces at most four scalars, independent
   * of interval width or revolution count.
   *
   * Repeated periodic extrema need one representative each; endpoint-equal
   * extrema are not appended twice.
   *
   * Only a bounded candidate array transfers to the current validation call, with
   * no angle history or native joint retained.
   */
  function constraintSwingCandidates(
    range: IAutoMovieAngleRange | null,
  ): number[] | null {
    if (range === null) return [0];
    if (range.min > range.max) return null;
    const candidates: number[] =
      range.min === range.max ? [range.min] : [range.min, range.max];
    const fullTurn: number = Math.ceil(range.min / 720) * 720;
    const halfTurn: number = Math.ceil((range.min - 360) / 720) * 720 + 360;
    if (fullTurn > range.min && fullTurn < range.max) candidates.push(fullTurn);
    if (halfTurn > range.min && halfTurn < range.max) candidates.push(halfTurn);
    return candidates;
  }

  /*
   * Append finite-bound faults and a separate inverted-order fault for an axis
   * interval.
   *
   * Axis admission precedes cone feasibility and remains independent of angle
   * projection.
   *
   * Nonfinite bounds do not receive an invented finite replacement.
   *
   * Min/max paths and the inclusive finite ordered interval are explicit.
   *
   * Two range tests and one ordering check take constant work.
   *
   * All three constraint axes share this exact admission rule.
   *
   * Only caller-owned fault rows remain; no angle table or pose cache is
   * retained.
   */
  function validateAngleRange(
    range: IAutoMovieAngleRange,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    if (range.min > range.max)
      collector.push(
        "range",
        path,
        `range min must be <= max, but was [${range.min}, ${range.max}]`,
        range,
      );
  }

  type AutoMovieLookAtRange =
    | "horizontalInner"
    | "horizontalOuter"
    | "verticalDown"
    | "verticalUp";

  const RANGES: readonly AutoMovieLookAtRange[] = [
    "horizontalInner",
    "horizontalOuter",
    "verticalDown",
    "verticalUp",
  ];

  const EYES: readonly AutoMovieHumanoidBone[] = ["leftEye", "rightEye"];

  /*
   * How far an axis may turn in its positive direction; `0` when immobile.
   */
  function positiveReach(range: IAutoMovieAngleRange | null): number {
    return Math.max(0, range?.max ?? 0);
  }

  /*
   * How far an axis may turn in its negative direction; `0` when immobile.
   */
  function negativeReach(range: IAutoMovieAngleRange | null): number {
    return Math.max(0, -(range?.min ?? 0));
  }

  /*
   * The most overlays one material may carry: each samples up to two images.
   */
  const MAXIMUM_OVERLAYS: number = 4;

  /*
   * The kinds whose pattern runs along an axis.
   */
  const DIRECTIONAL: readonly IAutoMovieProceduralSurface["kind"][] = [
    "wood",
    "fabric",
    "brushedMetal",
  ];

  /*
   * Admit a pattern piece and require UV0 on every part citing its material.
   */
  function validatePiece(
    piece: IAutoMovieProceduralSurface.IPiece,
    path: string,
    props: IAutoMovieValidateMaterialProcedural.IProps,
  ): void {
    const collector: IAutoMovieViolationAppendSurfaceItemsSink = props.collector;
    const at: string = `${path}.piece`;
    collector.positive(`${at}.tile.u`, piece.tile.u, "piece tile u");
    collector.positive(`${at}.tile.v`, piece.tile.v, "piece tile v");

    // The sheet is reached through the piece mesh's UV0.
    props.parts.forEach((part: IAutoMovieModelPart, index: number): void => {
      if (
        part.material === props.material.id &&
        (part.geometry.type !== "mesh" || part.geometry.mesh.uvs === null)
      )
        collector.push(
          "type",
          part.geometry.type === "mesh"
            ? `${props.partsPath}[${index}].geometry.mesh.uvs`
            : `${props.partsPath}[${index}].geometry`,
          `material "${props.material.id}" samples a pattern piece's sheet, so a part citing it needs a mesh with UV0`,
          part.geometry.type === "mesh" ? null : part.geometry.type,
        );
    });
  }

  /*
   * RFC 4648 section 4 base64: the standard alphabet in padded four-character
   * groups.
   */
  const BASE64: RegExp =
    /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

  /*
   * Base64 characters that cover the signature and the whole IHDR chunk body (33
   * bytes).
   */
  const HEADER_CHARACTERS: number = 44;

  /*
   * PNG colour types the viewer decodes: greyscale, RGB, greyscale-alpha, RGBA.
   */
  const COLOUR_TYPES: ReadonlySet<number> = new Set([0, 2, 4, 6]);

  /*
   * Declared per-axis adjacent-keyframe speed policy in degrees per second,
   * rather than a measured anatomical maximum.
   */
  const MAX_ANGULAR_SPEED_DEG_PER_S: number = 900;

  /*
   * Index prior joints by bone and flag shared axes whose degree delta divided by
   * positive dt exceeds900deg/s.
   *
   * Temporal ordering admission owns bad dt; this helper owns adjacent-frame
   * speed policy.
   *
   * Absent prior joints are skipped and null axis angles contribute zero.
   *
   * Warnings are temporal errors at the incoming pose path with reported speed.
   *
   * Prior/current joint populations cost expected O(P+C), with O(P) map storage.
   *
   * One prior-bone map serves all three axes of each current joint.
   *
   * The map releases after one pair and only collector rows remain.
   */
  function checkAngularSpeed(
    motion: IAutoMovieMotion,
    i: number,
    kp: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    const prev: IAutoMovieKeyframe = motion.keyframes[i - 1]!;
    const cur: IAutoMovieKeyframe = motion.keyframes[i]!;
    const dt: number = cur.time - prev.time;
    if (dt <= 0) return; // ordering/range already reported above

    const prevByBone: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(
      prev.pose.joints.map(
        (
          j: IAutoMovieJointPose,
        ): [AutoMovieHumanoidBone, IAutoMovieJointPose] => [j.bone, j],
      ),
    );
    for (const j of cur.pose.joints) {
      const p: IAutoMovieJointPose | undefined = prevByBone.get(j.bone);
      if (p === undefined) continue;
      const axes: readonly ["flexion", "abduction", "twist"] = [
        "flexion",
        "abduction",
        "twist",
      ] as const;
      for (const axis of axes) {
        const delta: number = Math.abs((j[axis] ?? 0) - (p[axis] ?? 0));
        const speed: number = delta / dt;
        if (speed > MAX_ANGULAR_SPEED_DEG_PER_S)
          collector.push(
            "temporal",
            `${kp}.pose`,
            `${j.bone} ${axis} changes ${delta.toFixed(0)}° in ${dt.toFixed(2)}s (${speed.toFixed(0)}°/s), exceeding ${MAX_ANGULAR_SPEED_DEG_PER_S}°/s`,
            speed,
          );
      }
    }
  }

  /*
   * Require four controls only for cubicBezier and restrict X controls to
   * inclusive[0,1].
   *
   * IsFiniteBezierTuple owns shape/finite admission before destructuring.
   *
   * Y controls may overshoot; non-cubic easing must carry null controls.
   *
   * The control tuple and exact bezier path preserve authored values without
   * clamping.
   *
   * Four control reads and fixed comparisons take constant work.
   *
   * Motion easing and the cubicBezier solver share the legal X-domain premise.
   *
   * Only diagnostic rows escape; no easing curve cache or sampler task is
   * retained.
   */
  function validateKeyframeBezier(
    kf: IAutoMovieKeyframe,
    kp: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    if (kf.easing !== "cubicBezier") {
      if (kf.bezier !== null)
        collector.push(
          "type",
          `${kp}.bezier`,
          "keyframe bezier controls are only valid for cubicBezier easing",
          kf.bezier,
        );
      return;
    }

    if (kf.bezier === null) {
      collector.push(
        "type",
        `${kp}.bezier`,
        "cubicBezier keyframes must carry four bezier control values",
        kf.bezier,
      );
      return;
    }

    // Control x's must lie in [0, 1], the CSS cubic-bezier constraint the easing
    // solver relies on (`cubicBezierEasing` documents that CSS-legal x's keep
    // x(s) monotone, so its Newton–bisection root-find is well-posed). An x
    // outside [0, 1] makes x(s) non-monotone: the solver returns whichever root
    // basin it lands in, a finite but wrong eased value the finiteness check
    // alone never catches (#1159). (y is unconstrained.)
    const [x1, , x2]: [number, number, number, number] = kf.bezier;
    if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1)
      collector.push(
        "range",
        `${kp}.bezier`,
        `cubicBezier control x's (x1, x2) must be within [0, 1] to keep the eased curve monotone, but were x1=${x1}, x2=${x2}`,
        kf.bezier,
      );
  }

  /*
   * Reject an empty trimmed profile/trait label.
   *
   * Capability metadata shares one nonblank identity/name predicate.
   *
   * The authored spelling is not trimmed or renamed.
   *
   * Faults preserve caller label/path and original string.
   *
   * S characters drive trim work and temporary text.
   *
   * Profile ids/names use the same check for current input.
   *
   * Only collector rows remain and no name registry is retained.
   */
  function nonBlank(
    value: string,
    path: string,
    label: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    if (value.trim().length === 0)
      collector.push("type", path, `${label} must be non-blank`, value);
  }

  /*
   * Report an already-seen string, then record it in the supplied set.
   *
   * The caller chooses profile-wide or per-profile trait scope.
   *
   * Duplicates are diagnosed without deleting or reordering traits.
   *
   * The supplied set is mutated and later duplicate paths are reported.
   *
   * Expected set lookup/insert costs depend on string hashing.
   *
   * One caller-owned set shares first-seen identity within its declared scope.
   *
   * The caller owns/releases the set and diagnostics; no global registry is
   * created.
   */
  function unique(
    seen: Set<string>,
    value: string,
    path: string,
    label: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    if (seen.has(value))
      collector.push("type", path, `${label} must be unique`, value);
    seen.add(value);
  }

  /*
   * Require positive capability mass/durability values.
   *
   * One scalar owner serves destruction metadata.
   *
   * Explicit zero/negative values are refused rather than replaced.
   *
   * Strict positivity and field-relative diagnostics are stated.
   *
   * Constant scalar comparisons plus failure text are required.
   *
   * Capability variants share this predicate for their positive fields.
   *
   * Only collector rows remain with no simulated response state.
   */
  function positive(
    value: number,
    path: string,
    label: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    if (value <= 0)
      collector.push("range", path, `${label} must be positive`, value);
  }

  /*
   * Require coefficients in(0,1] as resolveImpact admits.
   *
   * The trait gate aligns its hardness/penetrability domain with the response
   * owner.
   *
   * Zero is excluded by the response contract, not a fixture adjustment.
   *
   * Open lower and inclusive upper endpoints are explicit.
   *
   * Fixed scalar comparisons cost constant work.
   *
   * Both impact coefficients reuse the same admission rule.
   *
   * Only diagnostics remain; no impact simulation or native body is acquired.
   */
  function unitPositive(
    value: number,
    path: string,
    label: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    if (value <= 0 || value > 1)
      collector.push("range", path, `${label} must be within (0, 1]`, value);
  }

  /*
   * Delegate a finite inclusive scalar interval to collector.range.
   *
   * The field owner supplies restitution's interval and this wrapper preserves
   * diagnostics.
   *
   * No clamping or default changes invalid authored values.
   *
   * Supplied endpoints/path/label and append-only effect are stated.
   *
   * Constant scalar work plus failure text follows collector.range.
   *
   * Capability checks reuse the canonical collector interval semantics.
   *
   * Only caller-owned diagnostics remain and no resource is retained.
   */
  function bounded(
    value: number,
    min: number,
    max: number,
    path: string,
    label: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    return collector.range(path, value, min, max, label);
  }

  /*
   * Check a scalar's inclusive or exclusive minimum without rewriting it.
   */
  function intervalRange(
    value: number,
    min: number,
    exclusive: boolean,
    path: string,
    label: string,
    out: IAutoMovieViolationCollector,
    max: number = Infinity,
  ): void {
    if ((exclusive ? value <= min : value < min) || value > max)
      out.push(
        "range",
        path,
        `${label} must be within ${exclusive ? "(" : "["}${min}, ${max === Infinity ? "Infinity" : max}]`,
        value,
      );
  }

  /*
   * The first declaration of a node id, preserving its authored diagnostic
   * location during one tree validation.
   */
  interface IIndexedNode {
    /*
     * Borrowed node kept by the first-declaration id index.
     */
    node: IAutoMovieScriptNode;

    /*
     * Its original tree-array position for field-located findings.
     */
    index: number;
  }

  /*
   * Which parent kinds each node kind may refine. The refinement tree is
   * deliberately permissive where the design is silent (a tiny film may go
   * straight `intent → beat`), but never inverted: an act cannot hang under a
   * scene, a beat is always a leaf. `intent` is absent here because it is the
   * root and may have no parent at all.
   */
  const ALLOWED_PARENTS: Record<
    Exclude<IAutoMovieScriptNode["kind"], "intent">,
    ReadonlyArray<IAutoMovieScriptNode["kind"]>
  > = {
    act: ["intent", "group"],
    scene: ["intent", "act", "group"],
    group: ["intent", "act", "scene"],
    beat: ["intent", "act", "scene", "group"],
  };

  /*
   * Memoize each parent chain's first repeated node, then report in authored id
   * order.
   */
  function validateRefinementCycles(
    byId: ReadonlyMap<string, IIndexedNode>,
    out: IAutoMovieViolationCollector,
    path: string,
  ): void {
    const completed: Set<string> = new Set();
    const cycleAt: Map<string, string> = new Map();
    for (const id of byId.keys()) {
      if (completed.has(id)) continue;
      const trail: string[] = [];
      const active: Map<string, number> = new Map();
      let cursor: string | null = id;
      while (
        cursor !== null &&
        byId.has(cursor) &&
        !completed.has(cursor) &&
        !active.has(cursor)
      ) {
        active.set(cursor, trail.length);
        trail.push(cursor);
        cursor = byId.get(cursor)!.node.parent;
      }
      const cycleStart: number | undefined =
        cursor === null ? undefined : active.get(cursor);
      const repeated: string | undefined =
        cursor === null
          ? undefined
          : cycleStart === undefined
            ? cycleAt.get(cursor)
            : cursor;
      trail.forEach((node: string, index: number): void => {
        if (repeated !== undefined)
          cycleAt.set(
            node,
            cycleStart !== undefined && index >= cycleStart ? node : repeated,
          );
        completed.add(node);
      });
    }
    for (const [id, entry] of byId) {
      const repeated: string | undefined = cycleAt.get(id);
      if (repeated !== undefined)
        out.push(
          "type",
          `${path}[${entry.index}].parent`,
          `refinement chain of "${id}" is cyclic at "${repeated}"`,
          repeated,
        );
    }
  }

  /*
   * Read admitted endpoint world positions from the sampled resolved map.
   *
   * ValidateCapsule's reachability gate supplies the non-null lookup premise.
   *
   * Missing endpoints are not fabricated; callers must have gated this capsule.
   *
   * The returned pair borrows positions and does not copy the body's radius.
   *
   * Two expected-constant map lookups and one wrapper allocation are required.
   *
   * A sampled FK map serves both endpoints without another solve.
   *
   * The wrapper is sample-local and no resolved map/body handle is retained.
   */
  function resolveCapsule(
    capsule: IAutoMovieCapsuleProxy,
    resolved: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>,
  ): IResolveCapsuleResult {
    return {
      from: resolved.get(capsule.from)!,
      to: resolved.get(capsule.to)!,
    };
  }

  interface IValidateSelfIntersectionFirst {
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
  }

  interface IValidateSelfIntersectionSecond {
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
  }

  interface IResolveCapsuleResult {
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
  }

  /*
   * Index scene lights by their authored kind for the light channel gate.
   * Duplicate ids use last map assignment; scene admission owns uniqueness.
   */
  function stagedLightKinds(
    scene: IAutoMovieScene,
  ): ReadonlyMap<string, IAutoMovieLight["type"]> {
    return new Map(
      scene.lights.map(
        (light: IAutoMovieLight): [string, IAutoMovieLight["type"]] => [
          light.id,
          light.type,
        ],
      ),
    );
  }

  const MIN_RAMP_AXIS: number = 1e-9;

  /*
   * Absolute double-plan-area admission threshold of 1e-9 square metres; very
   * small nonzero rings are deliberately refused.
   */
  const MIN_RING_DOUBLE_AREA: number = 1e-9;

  /*
   * Delegate footprint and ground admission, then check color and availability.
   *
   * Footprint and height responsibilities are separated by the existing surface
   * schema.
   *
   * Caller-relative footprint/ground paths remain stable.
   *
   * Polygon/lattice sizes drive delegated costs.
   *
   * Surface helpers share the same collector and canonical polygon/height owners.
   *
   * Only caller-owned diagnostics remain; no terrain mesh is retained.
   */
  function validateSurface(
    surface: IAutoMovieSurface,
    path: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    validateSurfaceFootprint(surface, path, collector);
    validateSurfaceGround(surface, path, collector);
    if (surface.color !== undefined) {
      validateColor(surface.color, `${path}.color`, collector);
      const alpha: number | null = surface.color.a;
      if (alpha !== null && alpha !== 1)
        collector.push(
          "range",
          `${path}.color.a`,
          "a visible ground patch must be opaque",
          alpha,
        );
    }
    if (surface.availableFrom !== undefined && surface.availableFrom < 0)
      collector.push(
        "range",
        `${path}.availableFrom`,
        "a scoped surface availability start must be nonnegative",
        surface.availableFrom,
      );
  }

  /*
   * Build an admitted outer ring and each hole, then require strict nesting and
   * pairwise nonoverlap.
   *
   * Each ring is built once and reused for containment/contact comparisons.
   *
   * A touching hole is refused; concave outer footprints remain supported rather
   * than convexified.
   *
   * Hole paths identify outside/touching/overlapping authored rings.
   *
   * Ring admission and every hole pair can be quadratic in ring/hole population.
   *
   * Admitted ring objects share geometric facts across all comparisons.
   *
   * Temporary ring/hole arrays release; the collector retains faults and borrowed
   * authored rings.
   */
  function validateSurfaceFootprint(
    surface: IAutoMovieSurface,
    path: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    const outer: IAutoMovieFootprintRing | null = validateRing(
      surface.polygon,
      `${path}.polygon`,
      "surface footprint",
      collector,
    );
    const holes: (IAutoMovieFootprintRing | null)[] = (surface.holes ?? []).map(
      (hole: IAutoMovieVector3[], i: number): IAutoMovieFootprintRing | null =>
        validateRing(hole, `${path}.holes[${i}]`, "footprint hole", collector),
    );
    if (outer === null) return;
    holes.forEach((hole: IAutoMovieFootprintRing | null, i: number): void => {
      if (hole === null) return;
      const hp: string = `${path}.holes[${i}]`;
      if (!AutoMovieEnginePlanarGeometry.polygonInside(hole.plan, outer.plan))
        collector.push(
          "type",
          hp,
          "footprint hole must lie inside the surface footprint, but it reaches outside it",
          surface.holes![i],
        );
      else if (ringsTouch(hole, outer))
        collector.push(
          "type",
          hp,
          "footprint hole must lie strictly inside the surface footprint, but it touches the outer ring; author the notch in the outer ring instead",
          surface.holes![i],
        );
      for (let other: number = 0; other < i; ++other) {
        const before: IAutoMovieFootprintRing = holes[other]!;
        if (before !== null && AutoMovieEnginePlanarGeometry.polygonsOverlap(hole.plan, before.plan))
          collector.push(
            "type",
            hp,
            `footprint hole must stay clear of hole [${other}], but the two share plan area`,
            surface.holes![i],
          );
      }
    });
  }

  /*
   * Ask hole vertices against the outer ring and outer vertices against the hole
   * for boundary classification.
   *
   * Both directions catch flush hole edges and reflex outer vertices touching
   * hole edges.
   *
   * Containment is a caller premise; this vertex-boundary test is not a generic
   * segment intersection solver.
   *
   * The boolean answers contact between already nested admitted rings.
   *
   * H/O vertices each perform the other ring's classification, O(HO) worst-case.
   *
   * FootprintRingPlacement shares the canonical boundary policy with space
   * queries.
   *
   * Rings are borrowed and only a boolean escapes.
   */
  function ringsTouch(
    hole: IAutoMovieFootprintRing,
    outer: IAutoMovieFootprintRing,
  ): boolean {
    return (
      hole.points.some(
        (point: IAutoMovieVector3): boolean =>
          AutoMovieEngineSpace.footprintRingPlacement(outer, point.x, point.z) ===
          "boundary",
      ) ||
      outer.points.some(
        (point: IAutoMovieVector3): boolean =>
          AutoMovieEngineSpace.footprintRingPlacement(hole, point.x, point.z) ===
          "boundary",
      )
    );
  }

  /*
   * Check at least three points, absolute double area
   * above1e-9 and polygon simplicity.
   *
   * FootprintRing produces plan/area once and polygonIsSimple owns crossing
   * admission.
   *
   * Y is ignored and the fixed area threshold is an absolute square-metre policy,
   * not exact zero classification.
   *
   * Null prevents invalid rings from entering later containment comparisons.
   *
   * P points require linear area work and quadratic simplicity checks.
   *
   * The admitted ring is reused by containment/contact owners.
   *
   * Only a ring descriptor returns; points are borrowed and the collector owns
   * faults.
   */
  function validateRing(
    points: readonly IAutoMovieVector3[],
    path: string,
    label: string,
    collector: IAutoMovieViolationCollector,
  ): IAutoMovieFootprintRing | null {
    if (points.length < 3) {
      collector.push(
        "type",
        path,
        `a ${label} needs at least 3 points, but had ${points.length}`,
        points.length,
      );
      return null;
    }
    const ring: IAutoMovieFootprintRing =
      AutoMovieEngineSpace.footprintRing(points);
    if (Math.abs(ring.doubleArea) <= MIN_RING_DOUBLE_AREA) {
      collector.push(
        "type",
        path,
        `${label} points enclose no area: they are collinear or double back over one another`,
        points,
      );
      return null;
    }
    if (!AutoMovieEnginePlanarGeometry.polygonIsSimple(ring.plan)) {
      collector.push(
        "type",
        path,
        `${label} crosses itself, so it has no inside for the ground query to answer with`,
        points,
      );
      return null;
    }
    return ring;
  }

  /*
   * Require exactly one height rule or anchor/rampTo statement and check a nondegenerate
   * ramp axis.
   *
   * Height-rule and anchor owners retain their own scalar requirements.
   *
   * Squared XZ ramp distance below1e-9 is a fixed degeneracy policy, not a1nm
   * linear threshold.
   *
   * Missing/conflicting ground and exact field paths are documented.
   *
   * Rule lattice size drives delegated scans; anchor/ramp arithmetic is
   * fixed-size.
   *
   * Height and finite-anchor helpers are reused rather than another ground
   * evaluator.
   *
   * Only collector faults remain; no height sampler/cache or mesh is retained.
   */
  function validateSurfaceGround(
    surface: IAutoMovieSurface,
    path: string,
    collector: IAutoMovieViolationCollector,
  ): void {
    const rampTo: IAutoMovieVector3 | null = surface.rampTo ?? null;
    const anchored: boolean = surface.anchor !== undefined || rampTo !== null;
    if (surface.height !== undefined) {
      if (anchored)
        collector.push(
          "type",
          `${path}.height`,
          "a surface states its ground once: carry either a height rule or the anchor/rampTo pair, not both",
          surface.height,
        );
      validateSurfaceHeightRule(surface.height, `${path}.height`, collector);
      return;
    }
    if (surface.anchor === undefined) {
      collector.push(
        "type",
        `${path}.height`,
        "a surface must state its ground: give it a height rule or an anchor",
        surface.height,
      );
      return;
    }
    if (rampTo !== null) {
      const ax: number = rampTo.x - surface.anchor.x;
      const az: number = rampTo.z - surface.anchor.z;
      if (ax * ax + az * az < MIN_RAMP_AXIS)
        collector.push(
          "range",
          `${path}.rampTo`,
          "ramp axis is degenerate: rampTo must sit at a different (x, z) than anchor",
          rampTo,
        );
    }
  }

  function positiveSpacing(
    value: number,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): boolean {
    if (value > 0) return true;
    collector.push("range", path, "heightfield spacing must be positive", value);
    return false;
  }

  /*
   * The counts size the sample lattice and its loops, so they must be integers.
   */
  function dimension(
    value: number,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): boolean {
    if (Number.isSafeInteger(value) && value >= 2) return true;
    collector.push(
      "range",
      path,
      "a heightfield axis needs a safe integer count of at least two",
      value,
    );
    return false;
  }

  /* The builder and reader locate knots by this same binary64 expression. */
  function representableAxis(
    origin: number,
    spacing: number,
    count: number,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    let previous: number = origin;
    for (let index: number = 1; index < count; ++index) {
      const knot: number = origin + index * spacing;
      if (Math.abs(knot) === Infinity || knot <= previous) {
        collector.push(
          "range",
          path,
          `heightfield spacing must produce distinct knots that do not overflow binary64 at index ${index}`,
          spacing,
        );
        return;
      }
      previous = knot;
    }
  }

  /*
   * Media types a material's PBR slot may bind.
   */
  const MATERIAL_MEDIA: ReadonlySet<AutoMovieTextureMediaType> = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
  ]);

  /*
   * Media types a scene environment may bind.
   */
  const ENVIRONMENT_MEDIA: ReadonlySet<AutoMovieTextureMediaType> = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/vnd.radiance",
  ]);

  /*
   * Map Radiance header media to linear and supported8-bit image media to srgb
   * environment intent.
   *
   * The existing viewer decoding policy determines the environment's single color
   * interpretation.
   *
   * Header facts are metadata; this does not inspect transfer-function chunks or
   * decoded pixels.
   *
   * The returned closed intent feeds cross-slot contradiction checks.
   *
   * One media comparison takes constant work.
   *
   * Environment and material consumers share the same request-local intent
   * ledger.
   *
   * Only a string literal escapes and no image/decoder is retained.
   */
  function environmentIntent(
    facts: IAutoMovieTextureImageFacts,
  ): "srgb" | "linear" {
    return facts.mediaType === "image/vnd.radiance" ? "linear" : "srgb";
  }

  /*
   * Check registration, exact production/consumer authorization, allowed header
   * media and positive bounded pixel edges.
   *
   * The ledger owns identity and this helper owns the cited slot's closure
   * policy.
   *
   * It does not redigest bytes or certify complete image decoding.
   *
   * Unregistered/unreadable/disallowed assets report at the citing slot with
   * field-specific dimensions.
   *
   * One map lookup plus record-use scan and facts callback dominate; fixed
   * media/dimension checks follow.
   *
   * The coordinator shares its records map and the host may cache facts by
   * current byte identity.
   *
   * Only caller-owned diagnostics remain; asset/facts references are borrowed
   * without an image load.
   */
  function checkAsset(props: ICheckAssetProps): void {
    const record: IAutoMovieAssetProvenance | undefined = props.records.get(
      props.asset,
    );
    if (record === undefined) {
      props.out.push(
        "type",
        props.path,
        `texture asset "${props.asset}" is not registered in the project asset manifest; register its path, current digest and consumer binding before compiling`,
        props.asset,
      );
      return;
    }
    if (
      !record.uses.some(
        (use: IAutoMovieAssetUse): boolean =>
          use.production === props.input.production &&
          use.consumer.kind === props.consumer.kind &&
          use.consumer.id === props.consumer.id,
      )
    )
      props.out.push(
        "type",
        props.path,
        `asset "${props.asset}" carries no ${props.consumer.kind} use for "${props.consumer.id}" in production "${props.input.production}"; add the exact typed ledger entry`,
        props.consumer.id,
      );
    const facts: IAutoMovieTextureImageFacts | undefined = props.input.facts(
      props.asset,
    );
    if (facts === undefined) {
      props.out.push(
        "type",
        props.path,
        `asset "${props.asset}" is bound as an image but its bytes are not a readable PNG, JPEG, WebP or Radiance image`,
        props.asset,
      );
      return;
    }
    if (!props.media.has(facts.mediaType)) {
      props.out.push(
        "type",
        props.path,
        `asset "${props.asset}" is ${facts.mediaType}, which this slot cannot sample; expected one of ${[...props.media].sort(AutoMovieEngineText.compareCodeUnits).join(", ")}`,
        facts.mediaType,
      );
      return;
    }
    for (const axis of ["width", "height"] as const) {
      const value: number = facts[axis];
      if (value <= 0)
        props.out.push(
          "range",
          `${props.path}.${axis}`,
          `asset "${props.asset}" reports a ${axis} of ${value}; an image must measure a positive whole number of pixels`,
          value,
        );
      else if (value > AutoMovieEngineMaxTextureEdge)
        props.out.push(
          "range",
          `${props.path}.${axis}`,
          `asset "${props.asset}" is ${value} pixels wide on its ${axis}, past the ${AutoMovieEngineMaxTextureEdge} portable limit; downscale it in a recorded processing step`,
          value,
        );
    }
  }

  interface ICheckAssetPropsConsumer {
    kind: "material-texture" | "scene-environment" | "surface-graphic";
    id: string;
  }

  interface ICheckAssetProps {
    asset: string;
    path: string;
    consumer: ICheckAssetPropsConsumer;
    media: ReadonlySet<AutoMovieTextureMediaType>;
    out: IAutoMovieViolationCollector;
    input: IAutoMovieTextureClosureInput;
    records: ReadonlyMap<string, IAutoMovieAssetProvenance>;
  }

  const MATERIAL_SEGMENTS: ReadonlySet<string> = new Set([
    "material",
    "materials",
    "texture",
    "textures",
  ]);

  /*
   * Own-slot order: base color, metallic-roughness, normal, detail normal,
   * occlusion, emissive, then thickness.
   */
  const OWN_SLOTS: ReadonlyArray<IOwnSlot> = [
    { field: "baseColorTexture", colorSpace: "srgb" },
    { field: "metallicRoughnessTexture", colorSpace: "linear" },
    { field: "normalTexture", colorSpace: "linear" },
    { field: "detailNormalTexture", colorSpace: "linear" },
    { field: "occlusionTexture", colorSpace: "linear" },
    { field: "emissiveTexture", colorSpace: "srgb" },
    { field: "thicknessTexture", colorSpace: "linear" },
  ];

  interface IOwnSlot {
    field:
      | "baseColorTexture"
      | "metallicRoughnessTexture"
      | "normalTexture"
      | "detailNormalTexture"
      | "occlusionTexture"
      | "emissiveTexture"
      | "thicknessTexture";
    colorSpace: "srgb" | "linear";
  }

  /*
   * `\x89PNG\r\n\x1a\n`, then a 25-byte IHDR whose first two fields are the size.
   */
  const PNG_SIGNATURE: number[] = [
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ];

  /*
   * Read width/height from the24-byte PNG signature/IHDR prefix.
   *
   * Fixed offsets isolate this container's dimension extraction.
   *
   * Chunk length, CRC and pixel payload are not checked, so header facts do not
   * prove a complete PNG.
   *
   * The minimum prefix and media/dimension return versus null are explicit.
   *
   * Eight signature comparisons and fixed field reads take constant work.
   *
   * Shared ascii/beUint32 helpers decode header bytes without a pixel decoder.
   *
   * Only scalar facts escape; the source buffer remains borrowed.
   */
  function readPng(bytes: Uint8Array): IAutoMovieTextureImageFacts | null {
    if (bytes.length < 24) return null;
    if (
      PNG_SIGNATURE.some(
        (byte: number, index: number): boolean => bytes[index] !== byte,
      )
    )
      return null;
    if (ascii(bytes, 12, 4) !== "IHDR") return null;
    return {
      mediaType: "image/png",
      width: beUint32(bytes, 16),
      height: beUint32(bytes, 20),
    };
  }

  /*
   * The frame-header markers that carry a JPEG's dimensions.
   *
   * `0xC0`–`0xCF` are start-of-frame EXCEPT `0xC4` (Huffman tables), `0xC8` (a
   * reserved JPEG extension) and `0xCC` (arithmetic coding conditioning), which
   * are ordinary segments that happen to sit in the same range. Reading a size
   * out of one of those would report a table length as a pixel count.
   */
  const SOF_MARKERS: ReadonlySet<number> = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
  ]);

  /*
   * Walk JPEG marker segments to the first admitted SOF marker and extract
   * dimensions.
   *
   * Marker lengths advance one cursor; DRI state governs standalone
   * restart-marker admission.
   *
   * SOF extraction only requires dimension bytes, not a complete valid frame
   * segment or decodable scan payload.
   *
   * Unsupported/truncated marker walks return null and recognized SOF returns
   * header facts.
   *
   * Inspected bytes/marker segments drive linear scanning with constant working
   * state.
   *
   * SOF_MARKERS and endian readers are shared; no byte-identity cache is
   * retained.
   *
   * Only a facts row escapes; no decoded pixel or source buffer is retained.
   */
  function readJpeg(bytes: Uint8Array): IAutoMovieTextureImageFacts | null {
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let cursor: number = 2;
    let restartInterval: number = 0;
    while (cursor + 1 < bytes.length) {
      if (bytes[cursor] !== 0xff) return null;
      // A marker may be preceded by any number of 0xFF fill bytes.
      let marker: number = bytes[cursor + 1]!;
      while (marker === 0xff) {
        cursor += 1;
        if (cursor + 1 >= bytes.length) return null;
        marker = bytes[cursor + 1]!;
      }
      cursor += 2;
      // Standalone markers carry no length word: restart, TEM, and a second SOI.
      if (marker >= 0xd0 && marker <= 0xd7) {
        if (restartInterval === 0) return null;
        continue;
      }
      if (marker === 0x01 || marker === 0xd8) continue;
      if (cursor + 1 >= bytes.length) return null;
      const length: number = beUint16(bytes, cursor);
      if (length < 2) return null;
      if (marker === 0xdd) {
        if (length !== 4 || cursor + length > bytes.length) return null;
        restartInterval = beUint16(bytes, cursor + 2);
      }
      if (SOF_MARKERS.has(marker)) {
        if (cursor + 6 >= bytes.length) return null;
        return {
          mediaType: "image/jpeg",
          height: beUint16(bytes, cursor + 3),
          width: beUint16(bytes, cursor + 5),
        };
      }
      cursor += length;
    }
    return null;
  }

  /*
   * Read RIFF/WEBP first-chunk dimensions from VP8, VP8L or VP8X prefixes.
   *
   * Each closed header variant owns its fixed offsets and packed bit widths.
   *
   * RIFF/chunk lengths and complete image payloads are not validated.
   *
   * The three supported prefix forms return media/dimensions or null.
   *
   * Fixed bounded prefixes require constant reads and a small facts allocation.
   *
   * Ascii and little-endian owners are shared across variants.
   *
   * No decoder/byte buffer is retained after returning scalar facts.
   */
  function readWebp(bytes: Uint8Array): IAutoMovieTextureImageFacts | null {
    if (bytes.length < 30) return null;
    if (ascii(bytes, 0, 4) !== "RIFF" || ascii(bytes, 8, 4) !== "WEBP")
      return null;
    const chunk: string = ascii(bytes, 12, 4);
    if (chunk === "VP8 ") {
      if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a)
        return null;
      return {
        mediaType: "image/webp",
        width: leUint16(bytes, 26) & 0x3fff,
        height: leUint16(bytes, 28) & 0x3fff,
      };
    }
    if (chunk === "VP8L") {
      if (bytes[20] !== 0x2f) return null;
      const packed: number =
        bytes[21]! | (bytes[22]! << 8) | (bytes[23]! << 16) | (bytes[24]! << 24);
      return {
        mediaType: "image/webp",
        width: (packed & 0x3fff) + 1,
        height: ((packed >>> 14) & 0x3fff) + 1,
      };
    }
    if (chunk === "VP8X")
      return {
        mediaType: "image/webp",
        width: leUint24(bytes, 24) + 1,
        height: leUint24(bytes, 27) + 1,
      };
    return null;
  }

  /*
   * Inspect the capped ASCII header for the accepted Radiance signature and -Y/+X
   * resolution line.
   *
   * A bounded header regex avoids scanning or decoding radiance pixels.
   *
   * Only the supported axis spelling is recognized, and FORMAT/pixel payload
   * completeness is not certified.
   *
   * Null means no accepted dimension header, not proof of an invalid complete
   * container.
   *
   * At most512 bytes are converted/searched, with bounded temporary text.
   *
   * Ascii provides the shared byte-to-header conversion; current bytes are probed
   * anew.
   *
   * Only width/height facts escape; temporary header text releases without a
   * decoder.
   */
  function readHdr(bytes: Uint8Array): IAutoMovieTextureImageFacts | null {
    const head: string = ascii(bytes, 0, Math.min(bytes.length, 512));
    if (!head.startsWith("#?RADIANCE\n") && !head.startsWith("#?RGBE\n"))
      return null;
    const lines: string[] = head.split("\n");
    const blank: number = lines.indexOf("", 1);
    if (blank < 0) return null;
    const resolution: string = lines[blank + 1];
    if (resolution === undefined) return null;
    const parsed: RegExpExecArray | null = /^-Y (\d+) \+X (\d+)$/.exec(
      resolution,
    );
    if (parsed === null) return null;
    return {
      mediaType: "image/vnd.radiance",
      width: Number.parseInt(parsed[2]!, 10),
      height: Number.parseInt(parsed[1]!, 10),
    };
  }

  /*
   * Convert a bounded byte range to character codes for container header
   * comparison.
   *
   * A local loop avoids whole-buffer decoding for short magic/size headers.
   *
   * Offsets/counts are caller-owned admitted prefix bounds, not a generic file
   * parser.
   *
   * It returns fresh text from the requested byte interval.
   *
   * Requested count drives linear character construction/storage.
   *
   * PNG/WebP/HDR readers reuse the same header conversion.
   *
   * Only the returned string survives; source bytes remain borrowed.
   */
  function ascii(bytes: Uint8Array, offset: number, length: number): string {
    return String.fromCharCode(...bytes.subarray(offset, offset + length));
  }

  /*
   * Combine four big-endian bytes into an unsigned numeric header field.
   *
   * Byte-order arithmetic is shared by PNG dimension reads.
   *
   * The caller must establish four available bytes; missing input is not
   * repaired.
   *
   * Offset identifies the first byte and output represents an unsigned32-bit
   * quantity.
   *
   * Four reads and fixed arithmetic take constant work.
   *
   * PNG width/height share this decoder without retaining offsets/results.
   *
   * Only a scalar returns, with no buffer or parser state retained.
   */
  function beUint32(bytes: Uint8Array, offset: number): number {
    return (
      bytes[offset]! * 0x1000000 +
      (bytes[offset + 1]! << 16) +
      (bytes[offset + 2]! << 8) +
      bytes[offset + 3]!
    );
  }

  /*
   * Combine two big-endian bytes for JPEG lengths and dimensions.
   *
   * One endian owner serves marker traversal and SOF extraction.
   *
   * Callers establish the two-byte bounds before reading.
   *
   * The offset and unsigned16-bit result semantics are stated.
   *
   * Two reads and fixed arithmetic take constant work.
   *
   * JPEG segment/dimension reads share this operation.
   *
   * The borrowed buffer is not retained and only a scalar escapes.
   */
  function beUint16(bytes: Uint8Array, offset: number): number {
    return (bytes[offset]! << 8) | bytes[offset + 1]!;
  }

  /*
   * Combine two little-endian bytes for WebP dimension fields.
   *
   * The endian rule is separate from variant bit masks.
   *
   * The caller admits available bytes before this unchecked reader.
   *
   * The offset and unsigned16-bit result are explicit.
   *
   * Two reads and fixed arithmetic take constant work.
   *
   * The lossy prefix uses the same operation for both dimensions.
   *
   * Only the numeric result escapes; no buffer state remains.
   */
  function leUint16(bytes: Uint8Array, offset: number): number {
    return bytes[offset]! | (bytes[offset + 1]! << 8);
  }

  /*
   * Combine three little-endian bytes for extended WebP canvas fields.
   *
   * One fixed-width reader supports both canvas edges.
   *
   * Available prefix bytes are a caller premise rather than silently padded
   * input.
   *
   * The result is an unsigned24-bit header quantity before the caller adds one.
   *
   * Three reads take constant work without collection allocation.
   *
   * Extended WebP width/height share this byte-order operation.
   *
   * Only a scalar escapes and source bytes remain borrowed.
   */
  function leUint24(bytes: Uint8Array, offset: number): number {
    return (
      bytes[offset]! | (bytes[offset + 1]! << 8) | (bytes[offset + 2]! << 16)
    );
  }
}

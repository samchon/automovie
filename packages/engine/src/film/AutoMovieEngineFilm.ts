import {
  IAutoMovieCameraAction,
  AutoMovieHumanoidBone,
  IAutoMovieActionCall,
  IAutoMovieActionTarget,
  IAutoMovieBeatEndFootPlant,
  IAutoMovieBeatEndState,
  IAutoMovieBuiltEnvironment,
  IAutoMovieCameraClearanceReport,
  IAutoMovieCameraDepthPrecisionReport,
  IAutoMovieCameraIntent,
  IAutoMovieClip,
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledPredicateResult,
  IAutoMovieConstraintViolation,
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmTimeline,
  IAutoMovieInteractionEvent,
  IAutoMovieLight,
  IAutoMovieModel,
  IAutoMovieMotion,
  IAutoMoviePoseKeypoint,
  IAutoMovieProductionFrameRate,
  IAutoMoviePropBox,
  IAutoMoviePropSpec,
  IAutoMovieQuaternion,
  IAutoMovieReviewNote,
  IAutoMovieScene,
  IAutoMovieSceneNode,
  IAutoMovieScript,
  IAutoMovieScriptNode,
  IAutoMovieShot,
  IAutoMovieShotCoverage,
  IAutoMovieShotPredicate,
  IAutoMovieShotProgram,
  IAutoMovieShotStoryTime,
  IAutoMovieSkeleton,
  IAutoMovieStage,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
  IAutoMovieValidation,
  IAutoMovieVector3,
  IAutoMovieTrack,
  IAutoMovieBlockingActor,
  IAutoMovieCamera,
  IAutoMovieBlockingCoverage,
  IAutoMovieBeatEndActorState,
  IAutoMovieSequenceEntry,
  IAutoMovieLaunchAction,
  IAutoMovieReactAction,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorSection,
  IAutoMovieShotPerformance,
  IAutoMovieWorldLandmark,
  IAutoMoviePose,
  IAutoMovieShotSpatialSelector,
  IAutoMovieStorySyncPoint,
  IAutoMovieNode,
  IAutoMoviePropArticulation,
  IAutoMovieModelPart,
  IAutoMovieFormationBounds,
  IAutoMovieGaitCycle,
  IAutoMoviePerformance,
  AutoMovieBodyRegion,
  AutoMovieGrammarStyleIntent,
  IAutoMovieFormationMotion,
  IAutoMovieTransition,
  IAutoMoviePropRelationTarget,
  IAutoMovieStageSetPiece,
  IAutoMovieAffordance,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSurface,
  IAutoMovieClearanceBox,
  IAutoMovieBuiltSpace,
  IAutoMovieDiagnostic,
  IAutoMovieShotContract,
  IAutoMovieCompiledContractRealization,
  IAutoMovieShotEventContract,
  IAutoMovieShotParticipant,
  IAutoMovieFormationDesign,
  IAutoMovieFormationChunk,
  IAutoMovieCompiledFormationHero,
  IAutoMovieMountBinding,
  IAutoMovieFilmTimelineSegment,
  IAutoMovieBone,
  AutoMovieAffordanceKind,
  IAutoMoviePropRelation,
  IAutoMovieStageActor,
  IAutoMovieShotActorProgram,
  IAutoMovieCameraClearanceFinding,
  IAutoMovieCameraClearanceSphere,
  IAutoMovieStageCamera,
  IAutoMovieSpace,
  IAutoMovieStageLight,
  IAutoMovieShotSourceOutput,
} from "@automovie/interface";
import type {
  AutoMovieCameraFraming,
  AutoMovieGuidePass,
  AutoMovieSectionPlaneState,
  IAutoMovieActionSynthesizer,
  IAutoMovieActorContext,
  IAutoMovieActorWorldFrame,
  IAutoMovieAuthoringDiagnostic,
  IAutoMovieBlockedBeat,
  IAutoMovieBlocking,
  IAutoMovieCameraClearanceDeformationRadius,
  IAutoMovieCameraClearanceEvaluation,
  IAutoMovieCameraClearanceSampleTimes,
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieClassifySectionPlaneBox,
  IAutoMovieCompileCameraClearanceReports,
  IAutoMovieCompileCameraCoverage,
  IAutoMovieCompileCameraMove,
  IAutoMovieCompileDefinedShot,
  IAutoMovieCompileLaunch,
  IAutoMovieCompilePerformShotCameras,
  IAutoMovieCompilePerformShotLaunches,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMovieCompiledDefinedShot,
  IAutoMovieCompiledPerformance,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieComputeModelRestExtentY,
  IAutoMovieCoupleObjects,
  IAutoMovieCreatePerformShotSubjectFramer,
  IAutoMovieCut,
  IAutoMovieDefinedShot,
  IAutoMovieDeliveryCropNdc,
  IAutoMovieEditPlan,
  IAutoMovieEnginePerformShotActionPlan,
  IAutoMovieEnginePerformShotGateContext,
  IAutoMovieEvaluateCameraDepthPrecision,
  IAutoMovieEvaluateStorySync,
  IAutoMovieFilmBeautyLayer,
  IAutoMovieFilmOptics,
  IAutoMovieForgePlan,
  IAutoMovieForgedCast,
  IAutoMovieForgedProp,
  IAutoMovieFormationMemberExtent,
  IAutoMovieFormationSubjectBox,
  IAutoMovieFramedBox,
  IAutoMovieFramedSubject,
  IAutoMovieGatePerformShotCamera,
  IAutoMovieGrammarDiagnostic,
  IAutoMovieGrammarDiagnosticsToReviewNotes,
  IAutoMovieGrammarInput,
  IAutoMovieGrammarReading,
  IAutoMovieGrammarShotObservation,
  IAutoMovieInheritProductionLighting,
  IAutoMovieInspectGrammarCut,
  IAutoMovieIntersectsPerspectiveFrustumBox,
  IAutoMovieIntersectsPerspectiveFrustumSegment,
  IAutoMovieIntersectsPerspectiveFrustumSphere,
  IAutoMovieLaunchResult,
  IAutoMovieLocalSegmentMeetsPerspectiveFrustum,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieNormalizedGrammarShot,
  IAutoMovieObjectMotionGate,
  IAutoMoviePassageBlockage,
  IAutoMoviePerformShotFrameJob,
  IAutoMoviePerformShotProps,
  IAutoMoviePerformedShot,
  IAutoMoviePerformedShotSuccess,
  IAutoMoviePlantPerformShotStanceFeet,
  IAutoMoviePlaybackEditorialMarker,
  IAutoMoviePlaybackEntry,
  IAutoMoviePlaybackEvent,
  IAutoMoviePlaybackLayer,
  IAutoMoviePlaybackSample,
  IAutoMoviePlaybackTimeline,
  IAutoMoviePointSubjectBox,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMoviePreparePlaybackTimeline,
  IAutoMovieProductionFrameBoundaryToGridTick,
  IAutoMovieProductionFrameBoundaryToSeconds,
  IAutoMovieProductionFrameIntervalToGridTicks,
  IAutoMovieProductionRenderFrame,
  IAutoMovieProductionRenderLayersForPass,
  IAutoMovieProjectToNdc,
  IAutoMoviePropAnchorFrame,
  IAutoMoviePropBlockedPassages,
  IAutoMoviePropClearanceBounds,
  IAutoMoviePropOccupancyBounds,
  IAutoMoviePropSpaceContainsBounds,
  IAutoMoviePropSupportFace,
  IAutoMoviePropSupportGap,
  IAutoMovieRealizeShotContract,
  IAutoMovieRealizeShotContractProps,
  IAutoMovieResolveBeatProps,
  IAutoMovieResolveCameraAt,
  IAutoMovieResolveLensAt,
  IAutoMovieResolvePerformShotTarget,
  IAutoMovieResolvePoseKeypoints,
  IAutoMovieResolveProductionFrameRate,
  IAutoMovieResolveProductionLighting,
  IAutoMovieResolvedCamera,
  IAutoMovieReviewVisualRead,
  IAutoMovieSampledChannel,
  IAutoMovieSectionPlane,
  IAutoMovieSequence,
  IAutoMovieShotContractSubjectReader,
  IAutoMovieShotDefinition,
  IAutoMovieShotPhysicsAdvice,
  IAutoMovieStagedSet,
  IAutoMovieStagedSetSuccess,
  IAutoMovieStoryInterval,
  IAutoMovieStorySyncOutcome,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieValidatePerformShotFraming,
  IAutoMovieValidatePropAffordanceTarget,
  IAutoMovieValidatePropPlacementGeometry,
  IAutoMovieValidatePropPlacements,
  IAutoMovieViolationAppendSink,
  IAutoMovieViolationCollector,
  IAutoMovieCameraCoverageEntry,
  IAutoMovieCameraFrameEntry,
  IAutoMovieBallisticSolution,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMoviePerformShotCoverageJob,
  IAutoMoviePerformShotLaunchJob,
  IAutoMovieNodeChannel,
  AutoMovieLightProperty,
  IAutoMovieConnectorSectionAt,
  IAutoMovieTrim,
  IAutoMovieClipChannelGate,
  IAutoMovieChannel,
  IAutoMovieProfileApplication,
  IAutoMovieResolveViolation,
  IAutoMovieViolationAppendShotGateSink,
  IAutoMovieClassifyLocomoteGroundDisplacement,
  IAutoMovieArmChainFault,
  IAutoMovieGrammarSubjectObservation,
  IAutoMovieGrammarCameraObservation,
  IAutoMoviePerformedShotFailure,
  IAutoMovieFootfall,
  IAutoMovieTimedGround,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMoviePlantedFeet,
  IAutoMovieFootPlant,
  IAutoMovieMatrix4,
  IAutoMoviePropRelationTargetSurface,
  IAutoMoviePropRelationTargetPropAffordance,
  IAutoMovieFootprint,
  IAutoMovieHeightSurface,
  IAutoMovieGrammarStyleClaim,
  IAutoMovieResolvedBone,
  IAutoMovieProductionRenderLayer,
  IAutoMovieCameraClearanceRuntime,
  IAutoMovieCameraClearanceSample,
  IAutoMovieEvaluateCameraClearanceBox,
  IAutoMovieCameraClearanceObstacleState,
  IAutoMovieFog,
  IAutoMovieMedium,
  IAutoMovieAttachment,
  IAutoMovieAttachJob,
  IAutoMovieViolationAppendItemsSink,
  IAutoMovieGait,
  IAutoMovieLookAtAction,
  IAutoMovieYawPitch,
  IAutoMovieKeyframe,
  IAutoMovieRecoilPush,
  IAutoMovieJointPose,
  IAutoMovieExpression,
  AutoMovieEasing,
  AutoMovieExpressionPreset,
  IAutoMovieMaskedContent,
  IAutoMoviePlacement,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import type { AutoMovieEngineFilmTypes } from "./AutoMovieEngineFilmTypes";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { quaternionInterpolationCriticalRatios } from "../math/internal/quaternionInterpolationCriticalRatios";
import { adjacentFloat64 } from "../math/internal/adjacentFloat64";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { validateBlockingClock } from "./internal/validateBlockingClock";
import { validateBlockingAnchors } from "./internal/validateBlockingAnchors";
import { overflowsBinary64 } from "../math/internal/overflowsBinary64";
import { sampleTimes } from "../motion/internal/sampleTimes";
import { AutoMovieEngineFramingHeightFraction } from "./AutoMovieEngineFramingHeightFraction";
import { AutoMovieEngineFramingAimFraction } from "./AutoMovieEngineFramingAimFraction";
import { ease } from "../motion/internal/ease";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { solveMovingLaunch } from "../physics/internal/solveMovingLaunch";
import { solveBallisticLaunch } from "../physics/internal/solveBallisticLaunch";
import { projectileTrajectory } from "../physics/internal/projectileTrajectory";
import { projectileAt } from "../physics/internal/projectileAt";
import { compilePerformShotFocusPull } from "./internal/compilePerformShotFocusPull";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineResolve } from "../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineLightChannelProperties } from "../resolve/AutoMovieEngineLightChannelProperties";
import { modelRestPartsExtent } from "./internal/modelRestPartsExtent";
import { modelRestParts } from "./internal/modelRestParts";
import { builtElementRestMatrices } from "../architecture/internal/builtElementRestMatrices";
import { AutoMovieEnginePopulationFormation } from "../populationRuntime/AutoMovieEnginePopulationFormation";
import { checkCutPropContinuity } from "./internal/checkCutPropContinuity";
import { admitForgedCastEntries } from "./internal/admitForgedCastEntries";
import { AutoMovieEngineValidation } from "../validation/AutoMovieEngineValidation";
import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";
import { productionRuntimeModelId } from "../model/internal/productionRuntimeModelId";
import { AutoMovieEngineMinMeasuredSubjectHeight } from "./AutoMovieEngineMinMeasuredSubjectHeight";
import { AutoMovieEngineDefaultSubjectHeight } from "./AutoMovieEngineDefaultSubjectHeight";
import { midpoint } from "../math/internal/midpoint";
import { addPositiveModulo } from "../math/internal/addPositiveModulo";
import { positiveModulo } from "../math/internal/positiveModulo";
import { pushViolation } from "../validation/internal/pushViolation";
import { describeInvalidValue } from "../validation/internal/describeInvalidValue";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { bodyRegionBones } from "../perform/internal/bodyRegionBones";
import { classifyLocomoteGroundDisplacement } from "../motion/internal/classifyLocomoteGroundDisplacement";
import { AutoMovieEnginePositionalTargetShape } from "../perform/AutoMovieEnginePositionalTargetShape";
import { armChainFault } from "../kinematics/internal/armChainFault";
import { roundToThousandths } from "../math/internal/roundToThousandths";
import { AutoMovieEngineGrammarEpsilon } from "./AutoMovieEngineGrammarEpsilon";
import { memoizePerformShotSynthesis } from "./internal/memoizePerformShotSynthesis";
import { gatePerformShotScript } from "./internal/gatePerformShotScript";
import { appendLightMotionsArtifact } from "../validation/internal/appendLightMotionsArtifact";
import { admitShotEditorialMarkers } from "../validation/internal/admitShotEditorialMarkers";
import { appendPolygonBodyCuesArtifact } from "../validation/internal/appendPolygonBodyCuesArtifact";
import { copyPolygonBodyCue } from "./internal/copyPolygonBodyCue";
import { AutoMovieEngineFlame } from "./AutoMovieEngineFlame";
import { admitPerformShotSurfaces } from "./internal/admitPerformShotSurfaces";
import { gatePerformShotCompiledMotions } from "./internal/gatePerformShotCompiledMotions";
import { prepareSkeletonPoseResolution } from "../kinematics/internal/prepareSkeletonPoseResolution";
import { compilePerformShotPracticalLights } from "./internal/compilePerformShotPracticalLights";
import { performShotFootfalls } from "./internal/performShotFootfalls";
import { spaceGround } from "../space/internal/spaceGround";
import { prepareStageSupport } from "./staging/internal/prepareStageSupport";
import { STATIC_SUPPORT_HEIGHT_EPSILON } from "../motion/constants/STATIC_SUPPORT_HEIGHT_EPSILON";
import { sampleStanceTimes } from "../motion/internal/sampleStanceTimes";
import { AutoMovieEngineMotionPlanting } from "../motion";
import type { IStageGround } from "./staging/IStageGround";
import { roundProductionGridTick } from "./internal/roundProductionGridTick";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineStaging } from "./AutoMovieEngineStaging";
import { AutoMovieEngineSpace } from "../space";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { surfaceHeightAt } from "../space/internal/surfaceHeightAt";
import { transformedBoxBounds } from "../math/internal/transformedBoxBounds";
import { convexHull2D } from "../math/internal/convexHull2D";
import { propSupportProbes } from "./internal/propSupportProbes";
import { AutoMovieEngineGrammarStyleSuppression } from "./AutoMovieEngineGrammarStyleSuppression";
import { realizeShotCameraOutcome } from "./internal/realizeShotCameraOutcome";
import { AutoMovieEngineVelocityDt } from "./AutoMovieEngineVelocityDt";
import { exactPlaybackHardCut } from "./internal/exactPlaybackHardCut";
import { AutoMovieEngineDefaultKeypointBones } from "./AutoMovieEngineDefaultKeypointBones";
import { resolvePose } from "../kinematics/internal/resolvePose";
import { AutoMovieEngineCameraFramings } from "./AutoMovieEngineCameraFramings";
import { AutoMovieEngineCameraMoves } from "./AutoMovieEngineCameraMoves";
import { clipAxisAlignedInterval } from "../math/internal/clipAxisAlignedInterval";
import { prepareStageNodeClaim } from "./staging/internal/prepareStageNodeClaim";
import { admitStageCast } from "./staging/internal/admitStageCast";
import { admitStageSupport } from "./staging/internal/admitStageSupport";
import { resolveStagedFog } from "./staging/internal/resolveStagedFog";
import { resolveStagedMedium } from "./staging/internal/resolveStagedMedium";
import { validateStageCamera } from "./staging/internal/validateStageCamera";
import { resolveAttachment } from "../kinematics/internal/resolveAttachment";
import { AutoMovieEngineHumanoidJointAxes } from "../kinematics/AutoMovieEngineHumanoidJointAxes";
import { positionalTargetFault } from "../perform/internal/positionalTargetFault";
import { resumeActorSynthesisRuntime } from "../perform/internal/resumeActorSynthesisRuntime";
import { actorContextWorldFrame } from "../perform/internal/actorContextWorldFrame";
import { gaitMotion } from "../motion/internal/gaitMotion";
import { actorPointInModelSpace } from "../perform/internal/actorPointInModelSpace";
import { locomoteMotion } from "../motion/internal/locomoteMotion";
import { holdMotion } from "../motion/internal/holdMotion";
import { actorAimPoints } from "../perform/internal/actorAimPoints";
import { aimYawPitch } from "../kinematics/internal/aimYawPitch";
import { gazeChainJointsImplementation } from "../kinematics/internal/gazeChainJointsImplementation";
import { createDynamicActorPoseClip } from "../perform/internal/createDynamicActorPoseClip";
import { synthesizeActorReach } from "../perform/internal/synthesizeActorReach";
import { gestureMotion } from "../motion/internal/gestureMotion";
import { reactMotion } from "../motion/internal/reactMotion";
import { timeScaleMotion } from "../motion/internal/timeScaleMotion";
import { sequenceMotion } from "../motion/internal/sequenceMotion";
import { arrangeMotion } from "../motion/internal/arrangeMotion";
import { AutoMovieEngineBuiltEnvironmentWorkflow } from "../architecture/AutoMovieEngineBuiltEnvironmentWorkflow";
import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";

/** Public operations for Auto Movie Engine Film. */
export namespace AutoMovieEngineFilm {
  /**
   * Admit a parsed motion-take artifact before the host binds any saved
   * references.
   *
   * Accepts authored version 1 only. Checks exact record fields, unpadded
   * paths, lowercase SHA-256 digests, unique ledger keys, and nonnegative
   * clocks. The source module must appear in the file ledger and at least one
   * versioned provider must be named. Throws a path-specific diagnostic for a
   * malformed record or an unsupported version or replay mode. The result
   * borrows the parsed data; hosts independently rederive its facts before
   * replay.
   */
  export function admitMotionTake(input: unknown): IAutoMovieMotionTake {
    const take: Record<string, unknown> = object(input, "$take");
    if (take.version !== 1)
      throw new Error("take-version: expected version 1 at $take.version");
    if (take.replay !== "authored")
      throw new Error("take-replay: version 1 supports authored replay");

    properties(take, "$take", [
      "version",
      "production",
      "take",
      "source",
      "replay",
      "anchor",
      "provenance",
      ...(Object.hasOwn(take, "parent") ? ["parent"] : []),
    ]);
    identifier(take.production, "$take.production");
    identifier(take.take, "$take.take");
    const source: Record<string, unknown> = object(take.source, "$take.source");
    properties(source, "$take.source", ["module", "export"]);
    const modulePath: string = identifier(source.module, "$take.source.module");
    identifier(source.export, "$take.source.export");

    const anchor: Record<string, unknown> = object(take.anchor, "$take.anchor");
    properties(anchor, "$take.anchor", [
      "sequence",
      "entry",
      "shot",
      "outputSeconds",
      "sourceSeconds",
      "side",
    ]);
    identifier(anchor.sequence, "$take.anchor.sequence");
    identifier(anchor.shot, "$take.anchor.shot");
    if ((anchor.entry as number) < 0)
      invalid("$take.anchor.entry", "expected a nonnegative safe integer");
    seconds(anchor.outputSeconds, "$take.anchor.outputSeconds");
    seconds(anchor.sourceSeconds, "$take.anchor.sourceSeconds");
    if (anchor.side !== "before" && anchor.side !== "after")
      invalid("$take.anchor.side", 'expected "before" or "after"');

    const ledger: Record<string, unknown> = object(
      take.provenance,
      "$take.provenance",
    );
    properties(ledger, "$take.provenance", ["files", "providers", "seeds"]);
    const paths: Set<string> = uniqueRows(
      ledger.files,
      "$take.provenance.files",
      file,
    );
    if (!paths.has(modulePath))
      invalid("$take.source.module", "missing from provenance files");
    const providers: Set<string> = uniqueRows(
      ledger.providers,
      "$take.provenance.providers",
      provider,
    );
    if (providers.size === 0)
      invalid("$take.provenance.providers", "expected at least one provider");
    uniqueRows(ledger.seeds, "$take.provenance.seeds", seed);
    if (Object.hasOwn(take, "parent")) file(take.parent, "$take.parent");
    return input as IAutoMovieMotionTake;
  }

  /**
   * A node's animated world position over shot time: its staged `base` plus the
   * node-local root displacement `motion` carries at that instant, rotated into
   * the world by the node's staged `facing`.
   *
   * This is the read a `follow` camera uses to track a walking actor and a
   * `launch` uses to lead a moving target, under the same convention the
   * renderer applies: the root is node-local and turns with the node's facing.
   * A pose with no root holds the node at its base. The motion is sampled with
   * the sampler's own loop and clamp rules at shot-local seconds.
   *
   * @param base The node's staged world position, in metres.
   * @param facing The node's staged world rotation.
   * @param motion The node's compiled clip.
   * @returns A function from shot-local seconds to world position in metres.
   */
  export function animatedBaseAt(
    base: IAutoMovieVector3,
    facing: IAutoMovieQuaternion,
    motion: IAutoMovieMotion,
  ): (seconds: number) => IAutoMovieVector3 {
    return (seconds: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        base,
        AutoMovieEngineQuaternion.rotateVector(
          facing,
          AutoMovieEngineMotionSampling.sampleRoot(motion, seconds)?.translation ?? ZERO,
        ),
      );
  }

  /**
   * Throws `<path> must be positive.` when `value` is zero or negative.
   *
   * The film-grammar read refuses a malformed observation instead of reporting
   * it, so a threshold, a duration, a lens or a subject height at or below zero
   * stops the read before any projection divides by it.
   *
   * @param value Number that must be greater than zero.
   * @param path Dotted name of the field, used as the message prefix.
   */
  export function assertGrammarPositive(value: number, path: string): void {
    if (value <= 0) throw new Error(`${path} must be positive.`);
  }

  /**
   * Add analytical rotation extrema and one-sided key samples to shot
   * admission.
   *
   * Clips must have passed transform-track admission. Each loop repeats the
   * same component curve against the same direct limits, so one cycle suffices;
   * sequence authority can only replace an earlier track, never restore it. The
   * owner resolves the complete sequence, so a hidden track gains no authority.
   * Nearest representable neighbours check the values just inside key
   * boundaries, including shortest-arc quaternion sign changes and cross-clip
   * handoffs.
   */
  export function authoredRotationCriticalTimes(
    clips: readonly IAutoMovieClip[],
    shotDuration: number,
  ): Set<number> {
    const times: Set<number> = new Set();
    function keep(time: number): void {
      if (time >= 0 && time <= shotDuration) times.add(time);
    }
    for (const clip of clips) {
      const phases: Set<number> = new Set();
      for (const track of clip.tracks) {
        for (const time of track.times) phases.add(time);
        if (
          track.interpolation !== "linear" ||
          track.channel.kind !== "node" ||
          track.channel.path !== "rotation"
        )
          continue;
        for (let index: number = 0; index + 1 < track.times.length; index++) {
          const start: number = track.times[index]!;
          const end: number = track.times[index + 1]!;
          for (const ratio of quaternionInterpolationCriticalRatios(
            keyQuaternion(track, index),
            keyQuaternion(track, index + 1),
          ))
            phases.add(start * (1 - ratio) + end * ratio);
        }
      }
      for (const time of phases) {
        if (time < 0 || time > shotDuration) continue;
        keep(time);
        if (time > 0) keep(adjacentFloat64(time, false));
        if (time < shotDuration) keep(adjacentFloat64(time, true));
      }
    }
    return times;
  }

  /**
   * Assemble a node's baked world frame from one already sampled object-channel
   * map.
   *
   * Translation and rotation must both have started; otherwise null leaves
   * placement authority with the caller. Admitted complete channel values are a
   * premise. Components are copied into new records, except the borrowed
   * read-only unit scale when no scale track writes. This helper does not
   * choose authority or sample time.
   */

  /**
   * Map one shot-local time in seconds onto the production story clock,
   * originSeconds + localSeconds * rate, with an omitted rate meaning 1.
   *
   * The map is affine, so a shot that stretches or compresses time still lands
   * on the same clock as one that does not. Nothing is validated here: a
   * non-finite input, or an overflow, yields a non-finite story time.
   *
   * @param pin The shot's story-clock origin and optional playback rate.
   * @param localSeconds Shot-local time in seconds.
   * @returns Story-clock time in seconds.
   */
  export function autoMovieStoryTime(
    pin: IAutoMovieShotStoryTime,
    localSeconds: number,
  ): number {
    return pin.originSeconds + localSeconds * (pin.rate ?? 1);
  }

  /**
   * Map a shot-local window onto the story-clock interval it occupies, in
   * seconds.
   *
   * The edit places a shot in the presentation; this places a stretch of the
   * same shot in the story, either the whole shot ({ from: 0, to: duration })
   * or an event window inside it. Two windows may overlap here while their
   * shots sit far apart in the cut, which is a relationship a cut list cannot
   * express.
   *
   * Both ends go through {@link AutoMovieEngineFilm.autoMovieStoryTime}, so the
   * interval keeps the window's order exactly when the pin's rate is positive.
   * Nothing is validated here: a non-finite bound or pin yields a non-finite
   * end, and an inverted window yields an inverted interval, for the caller to
   * refuse.
   *
   * @param pin The shot's story-clock origin and optional playback rate.
   * @param window Shot-local seconds to map onto the story clock.
   * @returns The resulting story-clock interval.
   */
  export function autoMovieStoryInterval(
    pin: IAutoMovieShotStoryTime,
    window: IAutoMovieStoryInterval.IWindow,
  ): IAutoMovieStoryInterval.IResult {
    return {
      from: autoMovieStoryTime(pin, window.from),
      to: autoMovieStoryTime(pin, window.to),
    };
  }

  /**
   * Assemble a node's baked world transform from sampled channels, or return
   * null until both translation and rotation have started.
   */
  export function bakedTransformFromChannels(
    sampled: ReadonlyMap<string, IAutoMovieSampledChannel>,
    node: string,
  ): IAutoMovieTransform | null {
    const translation: number[] | undefined = sampled.get(
      `node:${node}:translation`,
    )?.value;
    const rotation: number[] | undefined = sampled.get(
      `node:${node}:rotation`,
    )?.value;
    if (translation === undefined || rotation === undefined) return null;
    const scale: number[] | undefined = sampled.get(`node:${node}:scale`)?.value;
    return {
      translation: { x: translation[0]!, y: translation[1]!, z: translation[2]! },
      rotation: {
        x: rotation[0]!,
        y: rotation[1]!,
        z: rotation[2]!,
        w: rotation[3]!,
      },
      scale:
        scale === undefined
          ? UNIT_SCALE
          : { x: scale[0]!, y: scale[1]!, z: scale[2]! },
    };
  }

  /**
   * Resolve a node's baked world transform from a sequence of object-motion
   * clips at one shot-local instant, the way playback reads them.
   *
   * Channels are selected by {@link sampleClipSequence}: per channel, the track
   * whose first key started latest by `t` wins, ties going to the later clip,
   * and a track that has not started writes nothing. Translation and rotation
   * are therefore chosen independently, so disjoint producer clips compose and
   * a later coupling hands off from an earlier one.
   *
   * Returns `null` while no clip has started writing both the node's
   * translation and its rotation; the node then stands where its staged
   * placement and pose put it, which the caller supplies. Scale comes from an
   * authorized scale track, else it is unit: the engine's attach and launch
   * bakers write no scale, and the staged scale of a set piece is not known
   * here, so a caller that needs it reads it from the scene node.
   */
  export function bakedTransformFromClipsAt(
    clips: readonly IAutoMovieClip[],
    node: string,
    t: number,
  ): IAutoMovieTransform | null {
    const sampled: Map<string, IAutoMovieSampledChannel> = AutoMovieEngineSequence.sampleClipSequence(
      clips,
      t,
    );
    return bakedTransformFromChannels(sampled, node);
  }

  /**
   * The id of the beat-kind node that claims one flat
   * {@link IAutoMovieScript.beats} entry, or null when there is no tree or no
   * node claims it.
   *
   * This is the join `validateScriptTree` enforces one-to-one on a committed
   * tree, and the lookup a beat-scoped consumer such as `locateOnBeat` uses to
   * place its feedback on the screenplay graph. On a tree that has not passed
   * that validation, the first claiming node in tree order is returned.
   */
  export function beatNodeOf(
    tree: readonly IAutoMovieScriptNode[] | null | undefined,
    beatId: string,
  ): string | null {
    if (tree === null || tree === undefined) return null;
    for (const node of tree)
      if (node.kind === "beat" && node.payload.beat === beatId) return node.id;
    return null;
  }

  /**
   * The blocking gate: check one beat's shot plan before any performance is
   * compiled from it, and report every contradiction at once.
   *
   * The checks are coherence, not craft:
   *
   * - The script's beat ids are unique, and the plan's beat is one of them;
   * - The beat duration is positive;
   * - Every actor intent belongs to a staged scene node, and its timing anchors
   *   lie inside `[0, duration]` in the order listed, because the list order is
   *   the causal order ("the loose before the hit");
   * - A node-kind hero camera target names a staged actor, set piece or camera,
   *   and the hero intent names a supported framing and move;
   * - Each optional `coverage` camera names a staged camera exactly once,
   *   checks staged membership for a node-kind target, and states a supported
   *   framing and move.
   *
   * When the prior beat's end state is supplied it becomes this beat's initial
   * condition: each carried actor must be a staged scene node listed once, and
   * the state is returned on success as `previous` so later stages resume from
   * it rather than resetting the world at the cut; without it `previous` is
   * null. This gate assumes typed records and does not validate carried pose
   * values, anchor cue identities or non-node target contents; `performShot`
   * owns later target resolution. Violation paths are rooted at `$script`,
   * `$input` for the blocking, and `$previous`.
   */
  export function blockBeat(
    script: IAutoMovieScript,
    staged: IAutoMovieStagedSetSuccess,
    blocking: IAutoMovieBlocking,
    previous?: IAutoMovieBeatEndState,
  ): IAutoMovieBlockedBeat {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    validateBlockingClock(out, script.beats, blocking);

    const nodeIds: Set<string> = new Set(
      staged.scene.nodes.map((n: IAutoMovieSceneNode): string => n.id),
    );
    blocking.actors.forEach(
      (intent: IAutoMovieBlockingActor, i: number): void => {
        if (!nodeIds.has(intent.node))
          out.push(
            "type",
            `$input.actors[${i}].node`,
            `intent must belong to a staged actor, but "${intent.node}" is not placed`,
            intent.node,
          );
        validateBlockingAnchors(
          out,
          `$input.actors[${i}].anchors`,
          intent.anchors ?? [],
          blocking.duration,
        );
      },
    );

    // A camera intent may favour any staged placement: an actor, a set piece,
    // or another camera. A plan the performance stage would realize must not be
    // refused one rung earlier (#1294).
    const cameraIds: Set<string> = new Set(
      staged.scene.cameras.map((c: IAutoMovieCamera): string => c.id),
    );
    const placedIds: Set<string> = new Set([...cameraIds, ...nodeIds]);
    validatePerformShotFraming(
      out,
      "$input.camera",
      blocking.camera.framing,
      blocking.camera.move,
    );

    if (
      blocking.camera.on.kind === "node" &&
      !placedIds.has(blocking.camera.on.node)
    )
      out.push(
        "type",
        "$input.camera.on.node",
        `the camera must favour something staged (an actor, a set piece, or another camera), but "${blocking.camera.on.node}" is not placed`,
        blocking.camera.on.node,
      );

    // Coverage uses the same vocabulary gate as the hero intent and frame actions.
    const covered: Map<string, number> = new Map();
    (blocking.coverage ?? []).forEach(
      (intent: IAutoMovieBlockingCoverage, i: number): void => {
        if (!cameraIds.has(intent.camera))
          out.push(
            "type",
            `$input.coverage[${i}].camera`,
            `a coverage camera must be a staged camera, but "${intent.camera}" is not`,
            intent.camera,
          );
        const first: number | undefined = covered.get(intent.camera);
        if (first !== undefined)
          out.push(
            "type",
            `$input.coverage[${i}].camera`,
            `coverage camera id "${intent.camera}" is duplicated; first declared at $input.coverage[${first}].camera`,
            intent.camera,
          );
        else covered.set(intent.camera, i);
        validatePerformShotFraming(
          out,
          `$input.coverage[${i}]`,
          intent.framing,
          intent.move,
        );
        if (intent.on.kind === "node" && !placedIds.has(intent.on.node))
          out.push(
            "type",
            `$input.coverage[${i}].on.node`,
            `a coverage camera must favour something staged (an actor, a set piece, or another camera), but "${intent.on.node}" is not placed`,
            intent.on.node,
          );
      },
    );

    if (previous !== undefined) {
      const carried: Map<string, number> = new Map();
      previous.actors.forEach(
        (actor: IAutoMovieBeatEndActorState, i: number): void => {
          const first: number | undefined = carried.get(actor.node);
          if (first !== undefined)
            out.push(
              "type",
              `$previous.actors[${i}].node`,
              `previous beat-end actor "${actor.node}" is duplicated; first declared at $previous.actors[${first}].node`,
              actor.node,
            );
          else carried.set(actor.node, i);
          if (!nodeIds.has(actor.node))
            out.push(
              "type",
              `$previous.actors[${i}].node`,
              `previous beat-end actor "${actor.node}" is not a staged scene node: a carried state must resume placed actors`,
              actor.node,
            );
        },
      );
    }

    return out.items.length > 0
      ? { success: false, violations: out.items }
      : { success: true, blocking, previous: previous ?? null };
  }

  /**
   * A pose-independent radius about a model's origin that contains its supplied
   * portable part geometry in any pose of its rig, in model-space metres.
   * External bytes and renderer-only deformation are outside this bound.
   *
   * `extent` is the model's rest-pose box from {@link computeModelRestExtent}. A
   * rest point `p` bound at a joint whose root-to-joint chain length is `c`
   * lies at most `|p| + c` from that joint; after any joint rotations the joint
   * stays within `c` of the root, so the posed point stays within `|p| + 2c` of
   * the origin. Non-negative normalized skin weights blend such bounded
   * positions convexly, so the same radius holds skinned vertices as well as
   * parts rigidly attached to a bone. `c` is the longest chain that reaches a
   * bone some part rides or some skin influences; bone rest scale is ignored
   * because neither engine forward kinematics nor the viewer applies it. A
   * model with no skeleton answers the farthest rest corner alone.
   *
   * The caller must have validated the model with `validateModel`, which
   * guarantees closed parent links and skin joint names that exist. Throws an
   * `Error` naming the rig or model when an otherwise finite chain or radius
   * overflows to infinity.
   */
  export function cameraClearanceDeformationRadius(
    model: IAutoMovieModel,
    extent: IAutoMovieCameraClearanceDeformationRadius.IExtent,
  ): number {
    const doubled: number = 2 * maximumRigReach(model);
    const radius: number = originRadius(extent) + doubled;
    if (overflowsBinary64(doubled) || overflowsBinary64(radius))
      throw new Error(
        `camera clearance deformation radius for model "${model.id}" overflows`,
      );
    return radius;
  }

  /**
   * Build the clearance sample clock of one shot: a function from a take's
   * camera motion to the strictly increasing shot-local seconds at which that
   * take must be inspected.
   *
   * The clock is the endpoint-inclusive fixed clock of `sampleRate` over
   * `duration`, refined by every key time of every actor motion, object clip
   * and the take's camera clip that falls strictly inside the shot, repeated
   * per cycle for a looping sequence. Each interval stays within one key
   * segment. Under admitted motion inputs, linear, step and named
   * non-overshooting easing keep translation and scale within their endpoint
   * ranges; quaternion rotation follows an arc instead of that chord and needs
   * the evaluator's separate rotation bound. This clock refuses `cubicBezier`
   * actor easing, `cubicspline` clip tracks and an open loop seam on a channel
   * the bound reads. It does not certify the evaluator's normalized-lerp or
   * changing-scale limits.
   *
   * The actor/object part is computed once and each take adds its camera
   * boundaries. Unboundable motion/clip interpolation or seams throw Error at
   * the corresponding call; a loop cycle count must also be a non-negative safe
   * integer so incrementing its enumeration index can progress. This
   * representability gate is not a workload budget, and representable
   * populations can still exhaust host resources.
   */
  export function cameraClearanceSampleTimes(
    props: IAutoMovieCameraClearanceSampleTimes.IProps,
  ): (cameraMotion: IAutoMovieShot["cameraMotion"]) => number[] {
    for (const motion of Object.values(props.motions)) {
      if (
        motion.keyframes.some(
          (keyframe: IAutoMovieMotion["keyframes"][number]): boolean =>
            keyframe.easing === "cubicBezier",
        )
      )
        throw new Error(
          `camera clearance cannot conservatively bound actor motion "${motion.id}" with cubicBezier easing; use linear, step, or named non-overshooting easing`,
        );
      if (!actorLoopIsClosed(motion))
        throw new Error(
          `camera clearance cannot conservatively bound actor motion "${motion.id}" across an open loop seam; close its root translation and clearance radius`,
        );
    }
    for (const clip of props.objectMotions)
      assertClipBoundable(clip, false, "its node translation and scale channels");
    // An unbounded rate or duration would never finish sampling, so it stays refused.
    if (props.sampleRate <= 0 || props.sampleRate === Infinity)
      throw new Error("$input.sampleRate must be greater than zero and bounded");
    if (props.duration < 0 || props.duration === Infinity)
      throw new Error("$input.duration must be non-negative and bounded");

    const shared: Set<number> = new Set(
      sampleTimes(props.duration, props.sampleRate),
    );
    for (const motion of Object.values(props.motions))
      addSequenceBoundaries(shared, props.duration, {
        duration: motion.duration,
        loop: motion.loop,
        times: motion.keyframes.map(
          (keyframe: IAutoMovieMotion["keyframes"][number]): number =>
            keyframe.time,
        ),
      });
    for (const clip of props.objectMotions)
      addSequenceBoundaries(shared, props.duration, clipSequence(clip));
    return (cameraMotion: IAutoMovieShot["cameraMotion"]): number[] => {
      const result: Set<number> = new Set(shared);
      if (cameraMotion !== null) {
        assertClipBoundable(cameraMotion, true, "its camera transform channels");
        addSequenceBoundaries(result, props.duration, clipSequence(cameraMotion));
      }
      return [...result].sort(
        (left: number, right: number): number => left - right,
      );
    };
  }

  /**
   * Reduce one positive production frame rate, in frames per second, to its
   * exact integer identity: a numerator and denominator with no common factor.
   *
   * A scalar is accepted only as a positive safe integer and read as `n/1`. A
   * fractional rate must be stated as a numerator and denominator, because a
   * decimal such as 29.97 does not identify the rate that produced it
   * (30000/1001). Throws when a scalar is not a positive safe integer or a term
   * is not a positive safe integer; the message names the rejected value.
   */
  export function canonicalProductionFrameRate(
    input: number | IAutoMovieProductionFrameRate,
  ): IAutoMovieProductionFrameRate {
    if (typeof input === "number") {
      if (input <= 0)
        throw new Error(
          `A scalar production frame rate must be a positive integer, but was ${input}. Supply an exact numerator and denominator for a fractional rate.`,
        );
      return { numerator: input, denominator: 1 };
    }
    if (input.numerator <= 0 || input.denominator <= 0)
      throw new Error(
        `Production frame rate ${input.numerator}/${input.denominator} must use positive integer terms.`,
      );
    const divisor: number = greatestCommonDivisor(
      input.numerator,
      input.denominator,
    );
    return {
      numerator: input.numerator / divisor,
      denominator: input.denominator / divisor,
    };
  }

  /**
   * Classify the edit relation between two output instants of one cut.
   *
   * Both instants resolve through the canonical playback mapping, so trims and
   * playback rates give each endpoint its retimed shot-local second, and an
   * instant on an entry's first output second belongs to that incoming entry.
   * One entry is continuous. A hard cut into the same shot at exactly the
   * source second where the previous entry stopped is a continuous seam. Every
   * other entry change, and any transition overlap at either instant, is a cut.
   * A declared break of that shot in `(before, after]` on its clock turns a
   * continuous relation into a discontinuity.
   *
   * @param props The cut, its layout, two output seconds and the deliberate
   *   breaks.
   * @returns The relation, with both shot clocks unless it is unavailable.
   */
  export function classifyAutoMoviePlaybackBoundary(
    props: IAutoMovieClassifyPlaybackBoundary.IProps,
  ): IAutoMovieClassifyPlaybackBoundary.IResult {
    const { sequence, timeline, before, after } = props;
    const entries: readonly IAutoMoviePlaybackEntry[] = timeline.entries;
    if (
      entries.length === 0 ||
      before < 0 ||
      after < before ||
      after >= timeline.runtime
    )
      return { success: false };

    const outgoing: IAutoMoviePlaybackEntry = playbackEntryAt(entries, before);
    const incoming: IAutoMoviePlaybackEntry = playbackEntryAt(entries, after);
    const first: IAutoMoviePlaybackSample = playbackSampleAt(
      sequence,
      entries,
      outgoing,
      before,
    );
    const second: IAutoMoviePlaybackSample = playbackSampleAt(
      sequence,
      entries,
      incoming,
      after,
    );
    const ends: IAutoMovieClassifyPlaybackBoundary.IEndpoints = {
      before: { entry: outgoing.entry, shot: first.shot, seconds: first.time },
      after: { entry: incoming.entry, shot: second.shot, seconds: second.time },
    };
    if (
      first.blend !== null ||
      second.blend !== null ||
      !(
        outgoing.entry === incoming.entry ||
        resumesShot(sequence.shots, outgoing, incoming)
      )
    )
      return { success: true, boundary: "cut", ...ends };

    const broken: boolean = (props.discontinuities ?? []).some(
      ({ shot, seconds }): boolean =>
        shot === first.shot && first.time < seconds && seconds <= second.time,
    );
    return {
      success: true,
      boundary: broken ? "discontinuity" : "continuous",
      ...ends,
    };
  }

  /**
   * Classify a world-space axis-aligned box, in metres, against a set of
   * section planes: `kept` when every plane keeps all of it, `cut` when some
   * plane removes all of it, and `crossed` otherwise. An empty plane list keeps
   * every box.
   *
   * Each plane uses two support corners rather than eight: over a box n̂·(p −
   * p0) is linear, so its extremes sit at the corners chosen per axis by the
   * normal's sign. The corner farthest toward the removed side decides whether
   * the box is wholly kept, and the opposite corner whether it is wholly
   * removed. A computed zero distance is kept. Binary64 boundary rounding and
   * overflow in the shared distance arithmetic remain; finite box coordinates
   * alone do not certify exact distances.
   *
   * Throws a `RangeError` when `min` exceeds `max` on an axis, because the
   * support corners of such a box are swapped and a box wholly kept would read
   * as cut; a degenerate plane throws as {@link sectionPlaneDistance} does.
   *
   * This tells a reviewer which subjects a section left in view. It is not
   * folded into {@link intersectsPerspectiveFrustumBox}: an authored camera
   * declares no plane, so folding it into delivery acceptance would add a term
   * that is always empty there while making the acceptance of a sliced subject
   * a silent decision.
   */
  export function classifyAutoMovieSectionPlaneBox(
    props: IAutoMovieClassifySectionPlaneBox.IProps,
  ): AutoMovieSectionPlaneState {
    for (const axis of AXES)
      if (props.min[axis] > props.max[axis])
        throw new RangeError(
          `Section box ${axis} range [${props.min[axis]}, ${props.max[axis]}] must have min not above max.`,
        );
    let crossed: boolean = false;
    for (const plane of props.planes) {
      function corner(removedSide: boolean): IAutoMovieVector3 {
        return {
          x: plane.normal.x > 0 === removedSide ? props.max.x : props.min.x,
          y: plane.normal.y > 0 === removedSide ? props.max.y : props.min.y,
          z: plane.normal.z > 0 === removedSide ? props.max.z : props.min.z,
        };
      }
      // If even the extreme toward the removed side survives, the whole box does.
      if (autoMovieSectionPlaneDistance(plane, corner(true)) <= 0) continue;
      // If even the extreme toward the kept side is removed, the whole box is.
      if (autoMovieSectionPlaneDistance(plane, corner(false)) > 0) return "cut";
      crossed = true;
    }
    return crossed ? "crossed" : "kept";
  }

  /**
   * The framing a subject's measured frame occupancy reads as: the framing
   * whose {@link AutoMovieEngineFramingHeightFraction} is nearest, by ratio, to
   * how many subject sizes the frame spans.
   *
   * `frameOccupancy` is the subject's share of the frame, in (0, ∞): its height
   * over the frame's height for a subject the frame holds vertically, or its
   * width over the frame's width for one whose width placed the camera. The
   * framing solve applies {@link AutoMovieEngineFramingHeightFraction} to both
   * axes, so the axis that fills more of its own side states the size
   * delivered, and `measureGrammarShotSize` passes the larger of the two.
   * Nearness is measured on a log scale, so `close` at 0.28 and `medium` at
   * 0.62 are separated where their ratio is even; an exact tie keeps the
   * framing listed first, wider before closer. Throws when the occupancy is not
   * positive.
   */
  export function classifyGrammarShotSize(
    frameOccupancy: number,
  ): IAutoMovieCameraIntent["framing"] {
    if (frameOccupancy <= 0) throw new Error("frameOccupancy must be positive.");
    const logVisibleSubjects: number = -Math.log(frameOccupancy);
    function distance(fraction: number): number {
      return Math.abs(logVisibleSubjects - Math.log(fraction));
    }
    let best: IAutoMovieCameraIntent["framing"] | null = null;
    let bestDistance: number = Infinity;
    for (const framing of Object.keys(
      AutoMovieEngineFramingHeightFraction,
    ) as IAutoMovieCameraIntent["framing"][]) {
      const candidate: number = distance(
        AutoMovieEngineFramingHeightFraction[framing],
      );
      if (candidate < bestDistance) {
        best = framing;
        bestDistance = candidate;
      }
    }
    return best!;
  }

  /**
   * Compile one coverage take: the alternate angle another staged camera plays
   * over a beat, as an {@link IAutoMovieShotCoverage} record.
   *
   * The camera clip comes from {@link compileCameraMove} with this camera as its
   * parameter, so the side staging gave it is the side the angle plays from,
   * and `cameraIntent` lists each entry's intent in entry order. The intent is
   * guide metadata for a render host and never feeds the solve. Entries must be
   * sorted by `start` and must not overlap, as for the hero take; an empty list
   * yields a locked-off take with `cameraMotion: null` and no intent spans.
   * Throws whatever {@link compileCameraMove} throws for a framing or move
   * outside the grammar.
   */
  export function compileCameraCoverage(
    props: IAutoMovieCompileCameraCoverage.IProps,
  ): IAutoMovieShotCoverage {
    return {
      camera: props.camera.id,
      cameraMotion: compileCameraMove({
        clipId: props.clipId,
        camera: props.camera,
        entries: props.entries,
        shotDuration: props.shotDuration,
        aspect: props.aspect,
        frameRate: props.frameRate,
      }),
      cameraIntent: props.entries.map(
        (entry: IAutoMovieCameraCoverageEntry): IAutoMovieCameraIntent =>
          entry.intent,
      ),
    };
  }

  /**
   * Compile a camera's `frame` entries into one clip of its world translation
   * and rotation, the deterministic shot grammar.
   *
   * Framing fixes the distance and the aim. The frame must show the framing's
   * {@link AutoMovieEngineFramingHeightFraction} multiple of the subject's
   * height vertically and of its width (twice `radius`) horizontally, each by
   * the pinhole fit `d = (visible / 2) / tan(half-angle)`, and the camera
   * stands at whichever distance is larger. It aims at
   * {@link AutoMovieEngineFramingAimFraction} of the height above the subject's
   * base. The camera approaches along its staged bearing, the direction from
   * the aim point to the staged camera, so the side staging chose is kept and
   * only the distance is solved; a camera staged on the aim point uses +Z.
   *
   * Move picks the path over the span `[start, start + duration]`, clipped to
   * the shot, where an `"auto"` duration runs to the next entry's start or the
   * shot end:
   *
   * - `static` holds one framed key at the start.
   * - `push-in` dollies from 1.25 to 0.8 times the framed distance, eased in and
   *   out.
   * - `orbit` swings 45 degrees about world up around the start aim, eased in and
   *   out.
   * - `truck` slides one framed distance toward the camera's screen-left while
   *   looking at the subject, eased in and out and riding the subject's
   *   animated base when it has one; a camera staged straight above or below
   *   uses world -X as screen-left.
   * - `follow` re-frames against the animated base at every key, or holds one
   *   framed key for an unsampled subject. Authored lookahead changes aim by
   *   reading the subject ahead of the key time up to the shot end. Translation
   *   uses the current sample.
   * - `whip` keeps the staged position and turns from the staged rotation onto
   *   the aim within 0.2 seconds, without solving a distance.
   *
   * Push-in, orbit, truck and follow are keyed at the span's ends and at every
   * delivery frame between them, the shot-local instants `k × denominator /
   * numerator` of `frameRate`. Keys are linear, so each delivered frame lands
   * on the path itself and the speed between frames is the eased path's own,
   * with no step from coarser sampling.
   *
   * An entry that is followed by another holds its last pose until its span
   * ends. An entry that starts where an earlier entry of positive span ended
   * continues from the pose the camera reached, taking its bearing and starting
   * distance from that position. A push-in, orbit, truck or sampled follow then
   * eases from the reached distance to its own framing's end distance, 0.8
   * times the framed distance for a push-in and the framed distance otherwise,
   * so it reverses only when that authored end lies farther out. A static
   * entry, or a follow of an unsampled subject, keeps the reached pose under
   * the previous entry's framing; under a different framing, an authored
   * re-frame, it takes its own framed distance. A continuing entry whose first
   * pose differs from the reached one, by a re-frame or a new aim, steps there:
   * the reached pose stays as its own key 1e-6 s before the start, so the
   * change is not spread over the previous entry. A gap between two entries
   * plays as a linear re-frame. A key landing within 1e-9 s of the previous one
   * otherwise replaces it, so a later entry at the same instant as a zero-span
   * one wins. Entries must be sorted by `start` and must not overlap, which
   * `performShot` checks. Returns null for no entries, and throws an `Error`
   * for a framing or move outside the grammar, an invalid `frameRate`, or a
   * frame index that is not a safe integer.
   *
   * @param props.clipId - Id the returned clip carries.
   * @param props.camera - The staged camera: its id names the tracks, its
   *   vertical field of view sets the fit, and its transform sets the bearing
   *   and the whip's position.
   * @param props.entries - Frame actions with their resolved subjects.
   * @param props.shotDuration - Shot length in seconds; the clip's duration.
   * @param props.aspect - Frame width over height for the horizontal fit. A
   *   camera states only its vertical field of view, so without this a subject
   *   with a `radius` cannot be fitted across the delivered frame. Omitted,
   *   non-finite or non-positive, it is 1, an assumed square frame; a narrower
   *   portrait output requires its actual aspect and is not bounded by that
   *   fallback. A subject with no `radius` is unaffected.
   * @param props.frameRate - Exact delivery frame rate the moving paths are
   *   keyed at; omitted, 24 frames per second.
   */
  export function compileCameraMove(
    props: IAutoMovieCompileCameraMove.IProps,
  ): IAutoMovieClip | null {
    const { clipId, camera, entries, shotDuration }: typeof props = props;
    if (entries.length === 0) return null;
    const halfY: number = Math.tan(((camera.fovY / 2) * Math.PI) / 180);
    const aspect: number =
      props.aspect !== undefined && props.aspect > 0 ? props.aspect : 1;
    const halfX: number = halfY * aspect;
    const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
      props.frameRate ?? FALLBACK_FRAME_RATE,
    );

    const keys: IKey[] = [];
    function push(
      t: number,
      pos: IAutoMovieVector3,
      rot: IAutoMovieQuaternion,
    ): void {
      const last: IKey | undefined = keys[keys.length - 1];
      // A zero-width segment would divide the sampler's local time by zero.
      if (last !== undefined && t <= last.t + SAME_INSTANT)
        keys[keys.length - 1] = { t: last.t, pos, rot };
      else keys.push({ t, pos, rot });
    }

    /*
     * Start an entry at `t`: from a reached pose it differs from, keep that pose
     * as its own key just before `t`, so the change is a step at `t` and not a
     * ramp across the previous entry, which replacing the reached key would be.
     */
    function begin(
      t: number,
      pos: IAutoMovieVector3,
      rot: IAutoMovieQuaternion,
      reached: IKey | null,
    ): void {
      if (reached === null || samePose(reached, pos, rot)) {
        push(t, pos, rot);
        return;
      }
      const prior: IKey | undefined = keys[keys.length - 2];
      const before: number =
        prior === undefined
          ? t - STEP_SECONDS
          : Math.max(t - STEP_SECONDS, (prior.t + t) / 2);
      keys[keys.length - 1] = { t: before, pos: reached.pos, rot: reached.rot };
      keys.push({ t, pos, rot });
    }

    // The previous entry's span and framing; its last key is the pose the
    // camera reached when it ends.
    let previous: ICompileCameraMovePrevious | null = null;
    entries.forEach((entry: IAutoMovieCameraFrameEntry, i: number): void => {
      const { action, subject }: IAutoMovieCameraFrameEntry = entry;
      const t0: number = action.start;
      const t1: number =
        action.duration === "auto"
          ? (entries[i + 1]?.action.start ?? shotDuration)
          : Math.min(t0 + action.duration, shotDuration);
      const reached: IKey | null =
        previous !== null &&
        previous.t1 > previous.t0 + SAME_INSTANT &&
        t0 <= previous.t1 + SAME_INSTANT
          ? keys[keys.length - 1]!
          : null;
      const reframed: boolean =
        previous !== null && previous.framing !== action.framing;
      previous = { t0, t1, framing: action.framing };

      if (
        !Object.prototype.hasOwnProperty.call(
          AutoMovieEngineFramingAimFraction,
          action.framing,
        )
      )
        throw new Error(`unknown camera framing "${String(action.framing)}"`);
      const aimOffset: number =
        subject.height * AutoMovieEngineFramingAimFraction[action.framing];
      function aimOf(base: IAutoMovieVector3): IAutoMovieVector3 {
        return {
          x: base.x,
          y: base.y + aimOffset,
          z: base.z,
        };
      }
      const aim0: IAutoMovieVector3 = aimOf(subject.base);
      if (action.move === "whip") {
        const origin: IKey = reached ?? {
          t: t0,
          pos: camera.transform.translation,
          rot: camera.transform.rotation,
        };
        push(t0, origin.pos, origin.rot);
        push(
          Math.min(t0 + WHIP_SECONDS, t1),
          origin.pos,
          lookRotation(AutoMovieEngineVector3.subtract(aim0, origin.pos)),
        );
        holdUntil(t1, i);
        return;
      }

      // A figure binds on height and a mass on width; `radius` is absent or zero
      // for a single body, which leaves the vertical fit alone.
      const fraction: number =
        AutoMovieEngineFramingHeightFraction[action.framing];
      const width: number = (subject.radius ?? 0) * 2;
      const distance: number = Math.max(
        (subject.height * fraction) / 2 / halfY,
        (width * fraction) / 2 / halfX,
      );

      // A continuing entry starts at the reached offset from its own aim. A
      // moving one eases from that distance to its own framing's end distance,
      // so it reverses only when that authored end lies farther out. A hold
      // keeps the reached distance unless its framing differs from the previous
      // entry's, an authored re-frame that steps to its own framed distance.
      const toReached: IAutoMovieVector3 | null =
        reached === null
          ? null
          : AutoMovieEngineVector3.subtract(reached.pos, aim0);
      const reach: number =
        toReached === null ? 0 : AutoMovieEngineVector3.length(toReached);
      const continues: boolean = reach >= SAME_INSTANT;
      const holds: boolean =
        action.move === "static" ||
        (action.move === "follow" && subject.at === null);
      const fromDistance: number =
        continues && !(holds && reframed)
          ? reach
          : action.move === "push-in"
            ? distance * PUSH_IN_FROM
            : distance;
      const toDistance: number = holds
        ? fromDistance
        : action.move === "push-in"
          ? distance * PUSH_IN_TO
          : distance;

      const toCamera: IAutoMovieVector3 = continues
        ? toReached!
        : AutoMovieEngineVector3.subtract(camera.transform.translation, aim0);
      const bearing: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(toCamera) < 1e-9
          ? { x: 0, y: 0, z: 1 }
          : AutoMovieEngineVector3.normalize(toCamera);
      const side: IAutoMovieVector3 = AutoMovieEngineVector3.cross(bearing, UP);
      const screenLeft: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(side) < 1e-9
          ? { x: -1, y: 0, z: 0 }
          : AutoMovieEngineVector3.normalize(side);

      /*
       * Fit position to the current base and orient toward the selected aim base.
       */
      function framedAt(
        base: IAutoMovieVector3,
        d: number,
        aimBase: IAutoMovieVector3 = base,
      ): IKey {
        const aim: IAutoMovieVector3 = aimOf(base);
        const pos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          aim,
          AutoMovieEngineVector3.scale(bearing, d),
        );
        const target: IAutoMovieVector3 = aimBase === base ? aim : aimOf(aimBase);
        return {
          t: 0,
          pos,
          rot: lookRotation(AutoMovieEngineVector3.subtract(target, pos)),
        };
      }

      /*
       * Eased progress of a key time through the span; a zero span is complete.
       */
      function eased(t: number): number {
        return ease("easeInOut", t1 > t0 ? (t - t0) / (t1 - t0) : 1);
      }

      /*
       * Camera distance from the aim at a key time, eased from start to end.
       */
      function distanceAt(t: number): number {
        return fromDistance + (toDistance - fromDistance) * eased(t);
      }

      /*
       * Write one key, the span's first through begin.
       */
      function key(
        t: number,
        pos: IAutoMovieVector3,
        rot: IAutoMovieQuaternion,
      ): void {
        if (t === t0) begin(t, pos, rot, reached);
        else push(t, pos, rot);
      }

      switch (action.move) {
        case "static": {
          const k: IKey = framedAt(subject.base, fromDistance);
          key(t0, k.pos, k.rot);
          break;
        }
        case "push-in": {
          for (const t of frameKeyTimes(t0, t1, rate)) {
            const f: IKey = framedAt(subject.base, distanceAt(t));
            key(t, f.pos, f.rot);
          }
          break;
        }
        case "orbit": {
          for (const t of frameKeyTimes(t0, t1, rate)) {
            const swing: IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.fromAxisAngle(
                UP,
                ORBIT_DEGREES * eased(t),
              );
            const u: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
              swing,
              bearing,
            );
            const pos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
              aim0,
              AutoMovieEngineVector3.scale(u, distanceAt(t)),
            );
            key(t, pos, lookRotation(AutoMovieEngineVector3.subtract(aim0, pos)));
          }
          break;
        }
        case "truck": {
          // Travel is perpendicular to the bearing, so the staged depth holds;
          // stage the camera on the other side for rightward travel.
          for (const t of frameKeyTimes(t0, t1, rate)) {
            const base: IAutoMovieVector3 = subject.at?.(t) ?? subject.base;
            const aim: IAutoMovieVector3 = aimOf(base);
            const pos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
              framedAt(base, distanceAt(t)).pos,
              AutoMovieEngineVector3.scale(
                screenLeft,
                distance * TRUCK_DISTANCE * eased(t),
              ),
            );
            key(t, pos, lookRotation(AutoMovieEngineVector3.subtract(aim, pos)));
          }
          break;
        }
        case "follow": {
          if (subject.at === null) {
            const k: IKey = framedAt(subject.base, fromDistance);
            key(t0, k.pos, k.rot);
            break;
          }
          const lookahead: number = action.lookahead ?? 0;
          for (const t of frameKeyTimes(t0, t1, rate)) {
            const base: IAutoMovieVector3 = subject.at(t);
            const aimTime: number = Math.min(t + lookahead, shotDuration);
            // Sample the current base before a future read can reuse its storage.
            const f: IKey =
              aimTime > t
                ? framedAt({ ...base }, distanceAt(t), subject.at(aimTime))
                : framedAt(base, distanceAt(t));
            key(t, f.pos, f.rot);
          }
          break;
        }
        default:
          throw new Error(`unknown camera frame move "${String(action.move)}"`);
      }
      holdUntil(t1, i);
    });

    /*
     * Hold the last pose to a span's end when another entry follows it.
     */
    function holdUntil(t1: number, i: number): void {
      const last: IKey = keys[keys.length - 1]!;
      if (i + 1 < entries.length && t1 > last.t + SAME_INSTANT)
        keys.push({ t: t1, pos: last.pos, rot: last.rot });
    }

    const times: number[] = keys.map((k: IKey): number => k.t);
    return {
      id: clipId,
      name: null,
      duration: shotDuration,
      loop: false,
      tracks: [
        {
          channel: { kind: "node", node: camera.id, path: "translation" },
          times,
          values: keys.flatMap((k: IKey): number[] => [
            k.pos.x,
            k.pos.y,
            k.pos.z,
          ]),
          interpolation: "linear",
        },
        {
          channel: { kind: "node", node: camera.id, path: "rotation" },
          times: [...times],
          values: keys.flatMap((k: IKey): number[] => [
            k.rot.x,
            k.rot.y,
            k.rot.z,
            k.rot.w,
          ]),
          interpolation: "linear",
        },
      ],
    };
  }

  /**
   * Compose the `launch` verb's engine primitives into one result: the
   * projectile's flight and the struck target's reaction, timed to the
   * engine-computed hit rather than a number the model had to guess.
   *
   * It {@link solveBallisticLaunch solves the aim} that connects `origin` to
   * `target` at `action.speed`, {@link projectileTrajectory bakes the flight}
   * into the projectile node's clip, and, when the launch carries an `onHit`
   * and strikes a node, schedules that node's `react` at the contact. Pass
   * `targetAt` to lead a moving target: the aim then solves through
   * {@link solveMovingLaunch} against where the mover will be when the
   * projectile arrives, and `target` only names the fallback sightline.
   *
   * Times differ by output. The clip is flight-local, keyed over `[0, hitTime]`
   * with id `trajectory:<projectile>`, and the caller shifts it by
   * `action.start` onto the shot clock. The `react` start, the event times, and
   * `targetAt`'s argument are shot-local seconds, so the hit lands at
   * `action.start + hitTime`. The events are a `contact` always, a `hit` when a
   * node is struck, and a `fall` when the react unbalances it; their
   * `actionIndex` is null for the caller to stamp.
   *
   * Returns null when the target is out of range at that speed. Throws
   * `RangeError` when `onHit` has no `targetNode`, because no actor can perform
   * that requested reaction.
   */
  export function compileLaunch(
    props: IAutoMovieCompileLaunch.IProps,
  ): IAutoMovieLaunchResult | null {
    const action: IAutoMovieLaunchAction = props.action;
    if (action.onHit !== undefined && props.targetNode === null)
      throw new RangeError(
        "A launch's onHit requires a targetNode identifying the struck actor; point and group aims identify no actor to recoil.",
      );
    const gravity: IAutoMovieVector3 = props.gravity ?? AutoMovieEngineGravity.DOWN;
    const arc: "direct" | "high" = props.arc ?? "direct";
    const targetAt: ((t: number) => IAutoMovieVector3) | undefined =
      props.targetAt;

    // The lead solver measures time from the release, so the mover is read at
    // the release instant plus flight time on the shot clock.
    const solution: IAutoMovieBallisticSolution | null =
      targetAt !== undefined
        ? solveMovingLaunch(
            props.origin,
            (flight: number): IAutoMovieVector3 =>
              targetAt(action.start + flight),
            action.speed,
            gravity,
            arc,
          )
        : solveBallisticLaunch(
            props.origin,
            props.target,
            action.speed,
            gravity,
            arc,
          );
    if (solution === null) return null;

    const projectile: IAutoMovieProjectile = {
      origin: props.origin,
      velocity: solution.velocity,
      gravity,
    };
    const clip: IAutoMovieClip = projectileTrajectory(
      action.projectile,
      projectile,
      solution.hitTime,
      props.fps,
    );
    const landing: IAutoMovieProjectileState = projectileAt(
      projectile,
      solution.hitTime,
    );
    const hitAt: number = action.start + solution.hitTime;
    const targetNode: string | null = props.targetNode;

    let react: IAutoMovieReactAction | null = null;
    if (action.onHit !== undefined && targetNode !== null) {
      // The blow comes from one metre upstream along the incoming velocity, so
      // `target - from` points down the projectile's travel and the synthesiser
      // recoils the body that way. A projectile arriving still has no direction,
      // so the sightline from the origin to the impact is used instead.
      const aimRef: IAutoMovieVector3 =
        targetAt !== undefined ? landing.position : props.target;
      const incoming: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(landing.velocity) < STILL_SPEED
          ? AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(aimRef, props.origin),
            )
          : AutoMovieEngineVector3.normalize(landing.velocity);
      react = {
        verb: "react",
        actor: targetNode,
        start: hitAt,
        duration: "auto",
        from: {
          kind: "point",
          point: AutoMovieEngineVector3.subtract(landing.position, incoming),
        },
        force: action.onHit.force,
        unbalance: action.onHit.unbalance,
      };
    }
    const sourceActor: string | null = firstActor(action);
    const events: IAutoMovieInteractionEvent[] = [
      {
        id: `contact:${action.projectile}:${targetNode ?? "point"}:${eventTimeKey(hitAt)}`,
        kind: "contact",
        source: "collisionSolver",
        time: hitAt,
        actor: sourceActor,
        target: targetNode,
        object: action.projectile,
        point: landing.position,
        actionIndex: null,
        reaction: null,
        velocity: landing.velocity,
      },
    ];
    if (targetNode !== null) {
      events.push({
        id: `hit:${action.projectile}:${targetNode}:${eventTimeKey(hitAt)}`,
        kind: "hit",
        source: "impactOutput",
        time: hitAt,
        actor: sourceActor,
        target: targetNode,
        object: action.projectile,
        point: landing.position,
        actionIndex: null,
        reaction: react === null ? null : targetNode,
        velocity: landing.velocity,
      });
      if (react?.unbalance === true)
        events.push({
          id: `fall:${targetNode}:${eventTimeKey(hitAt)}`,
          kind: "fall",
          source: "impactOutput",
          time: hitAt,
          actor: targetNode,
          target: null,
          object: action.projectile,
          point: landing.position,
          actionIndex: null,
          reaction: targetNode,
        });
    }

    return {
      clip,
      react,
      hitTime: solution.hitTime,
      hitPoint: landing.position,
      velocity: solution.velocity,
      events,
    };
  }

  /**
   * Compile the camera fields of a performed shot: the live camera's move, its
   * per-span intent, one alternate take per coverage job, and the clearance
   * reports.
   *
   * The live camera's `frame` moves, already sorted by start, compile through
   * {@link compileCameraMove} into the clip `cam:<scope>`; with no move the
   * camera is locked off and the clip is null. Each move's intent carries its
   * framing, move, focal length and focus, ordinary focus resolved to the
   * opening point the input gate accepted. An authored focus pull resolves two
   * lens marks after actor and object motion are compiled. A downstream host
   * reads the intent independently of the camera path. Each coverage job plays
   * its one framing across the whole beat from its own staged camera, as the
   * clip `cam:<scope>:<camera>`, so a host can cut to the angle at any instant,
   * with no focus or focal length invented for it. Every subject is measured by
   * one {@link createPerformShotSubjectFramer}, so hero and coverage frame the
   * same subject. {@link compileCameraClearanceReports} then reports any take
   * whose physical envelope is obstructed into the context's collector.
   *
   * @param context The shot's staged tables and collector.
   * @param props.liveCamera The live camera id the camera gate settled.
   * @param props.frames The live camera's moves, sorted by start.
   * @param props.coverageJobs The coverage takes the camera gate admitted.
   * @param props.scope Clip id scope: the shot id when given, else the beat id.
   * @param props.frameFormat Delivery raster and clock: its width over height
   *   is the framing aspect, a non-positive side or none giving a square fit,
   *   and its `fps` and `frameRate` key the moving paths, the compiler's 24 fps
   *   fallback applying without `fps`. A rate `resolveProductionFrameRate`
   *   refuses is a `range` violation at `$input.frameFormat.fps`.
   * @param props.models Compiler-owned models of the staged nodes, if any.
   * @param props.formationMotions The shot's compact formation cues.
   * @param props.motions The compiled actor clips by node id.
   * @param props.objectMotions Every object clip in producer order.
   * @param props.rotations Each staged node's world rotation, by id.
   * @param props.runtime The clearance runtime, when the caller supplied one.
   * @returns The shot's camera fields.
   */
  export function compilePerformShotCameras(
    context: IAutoMovieEnginePerformShotGateContext,
    props: IAutoMovieCompilePerformShotCameras.IProps,
  ): Pick<
    IAutoMovieShot,
    "cameraMotion" | "cameraIntent" | "coverage" | "cameraClearance"
  > {
    const duration: number = context.performance.duration;
    const format: IAutoMovieCompilePerformShotCameras.IProps["frameFormat"] =
      props.frameFormat;
    const aspect: number | undefined =
      format === undefined || format.width <= 0 || format.height <= 0
        ? undefined
        : format.width / format.height;
    const frameRate: IAutoMovieProductionFrameRate | undefined =
      deliveryFrameRate(context, format);
    const hero: IAutoMovieCamera = context.staged.scene.cameras.find(
      (camera: IAutoMovieCamera): boolean => camera.id === props.liveCamera,
    )!;
    const frame: (
      on: IAutoMovieActionTarget,
      start?: number,
    ) => IAutoMovieFramedSubject = createPerformShotSubjectFramer(context, props);
    const cameraMotion: IAutoMovieClip | null = compileCameraMove({
      clipId: `cam:${props.scope}`,
      camera: hero,
      entries: props.frames.map(
        (job: IAutoMoviePerformShotFrameJob): IAutoMovieCameraFrameEntry => ({
          action: job.action,
          subject: frame(job.action.on, job.action.start),
        }),
      ),
      shotDuration: duration,
      aspect,
      frameRate,
    });
    const coverage: IAutoMovieShotCoverage[] = props.coverageJobs.map(
      ({
        intent,
        camera,
      }: IAutoMoviePerformShotCoverageJob): IAutoMovieShotCoverage =>
        compileCameraCoverage({
          camera,
          clipId: `cam:${props.scope}:${camera.id}`,
          entries: [
            {
              action: {
                verb: "frame",
                actor: camera.id,
                start: 0,
                duration: "auto",
                framing: intent.framing,
                move: intent.move,
                on: intent.on,
              },
              subject: frame(intent.on),
              intent: {
                start: 0,
                framing: intent.framing,
                move: intent.move,
                focus: null,
                focalLength: null,
              },
            },
          ],
          shotDuration: duration,
          aspect,
          frameRate,
        }),
    );
    const cameraClearance: IAutoMovieShot["cameraClearance"] =
      compileCameraClearanceReports({
        scene: context.staged.scene,
        hero: { camera: hero, motion: cameraMotion },
        coverage,
        duration,
        motions: props.motions,
        objectMotions: props.objectMotions,
        models: props.models ?? [],
        runtime: props.runtime,
        out: context.out,
      });
    return {
      cameraMotion,
      cameraIntent: props.frames.map(
        (
          job: IAutoMoviePerformShotFrameJob,
          index: number,
        ): IAutoMovieCameraIntent => {
          const action: IAutoMoviePerformShotFrameJob["action"] = job.action;
          const pull: ReturnType<typeof compilePerformShotFocusPull> =
            action.focusPull === undefined
              ? null
              : compilePerformShotFocusPull(
                  context,
                  props,
                  job,
                  props.frames[index + 1]?.action.start ?? duration,
                );
          return {
            start: action.start,
            framing: action.framing,
            move: action.move,
            focus:
              action.focusPull !== undefined
                ? (pull?.focus ?? null)
                : action.focus === undefined
                  ? null
                  : resolvedPerformShotPoint(context, action.focus),
            focalLength: action.focalLength ?? null,
            ...(action.fNumber === undefined ? {} : { fNumber: action.fNumber }),
            ...(pull === null ? {} : { focusPull: pull.focusPull }),
          };
        },
      ),
      coverage,
      ...(cameraClearance === undefined ? {} : { cameraClearance }),
    };
  }

  /**
   * Solve every gated launch, bake each projectile's flight onto the shot
   * clock, and fold each target's engine-timed recoil into the stage list.
   *
   * Runs before the performance compiles, so an injected recoil rides the same
   * synthesis and range-of-motion gate as an authored `react`. For each job:
   *
   * - A `bone` aim with a live resolver leads the bone as it moves. A node aim
   *   whose target carries a `locomote` leads the node's animated base,
   *   compiled from that node's own actions; its own recoil fires at impact,
   *   past the lead window, so it does not perturb the path being sampled. Any
   *   other aim is the plain intercept.
   * - A flight that cannot reach the target at the given speed, or that lands
   *   more than `1e-9` s after the shot ends, is one `range` violation at the
   *   action's `speed`, and contributes nothing.
   * - Flight keys shift by the action start and the clip spans the shot. Before
   *   its first key, sampleClipSequence gives that flight no channel authority,
   *   leaving staged placement or an earlier started clip in charge; after
   *   landing its last key holds. Later flights of one projectile receive the
   *   id suffix :<n>.
   * - The flight's events carry the action's index, and its recoil, when the
   *   launch has one, is appended to `plan.stageActions` with the violation
   *   path of the launch's `onHit`, because the recoil has no `region` field of
   *   its own. The recoil stays exempt from the region-overlap gate: the engine
   *   schedules it at an instant the author cannot know, and the layering
   *   envelope bounds its blend to the flinch window.
   *
   * @param context The shot's staged tables and collector.
   * @param plan The action plan; recoils are appended to its stage list.
   * @param synthesize The shot's memoized synthesizer.
   * @param rotations Each staged node's world rotation, by id.
   * @returns The baked flight clips and their events, in job order.
   */
  export function compilePerformShotLaunches(
    context: IAutoMovieEnginePerformShotGateContext,
    plan: IAutoMovieEnginePerformShotActionPlan,
    synthesize: IAutoMovieActionSynthesizer,
    rotations: ReadonlyMap<string, IAutoMovieQuaternion>,
  ): IAutoMovieCompilePerformShotLaunches.IResult {
    const duration: number = context.performance.duration;
    const clips: IAutoMovieClip[] = [];
    const events: IAutoMovieInteractionEvent[] = [];
    const flights: Map<string, number> = new Map();
    for (const job of plan.launches) {
      const result: IAutoMovieLaunchResult | null = compileLaunch({
        action: job.action,
        origin: job.origin,
        target: job.target,
        targetNode: job.targetNode,
        targetAt: leadOf(context, plan, job, synthesize, rotations),
      });
      const path: string = `${context.base}[${job.index}].speed`;
      if (result === null) {
        context.out.push(
          "range",
          path,
          `the launch cannot reach its target at ${job.action.speed} m/s, raise the speed or move the shooter closer`,
          job.action.speed,
        );
        continue;
      }
      const hitAt: number = job.action.start + result.hitTime;
      if (hitAt > duration + 1e-9) {
        context.out.push(
          "range",
          path,
          `the launch lands at ${hitAt}s, outside the shot ending at ${duration}s, fire earlier, raise the speed, or lengthen the shot`,
          job.action.speed,
        );
        continue;
      }
      const flight: number = (flights.get(result.clip.id) ?? 0) + 1;
      flights.set(result.clip.id, flight);
      clips.push({
        ...result.clip,
        id: flight === 1 ? result.clip.id : `${result.clip.id}:${flight}`,
        duration,
        tracks: result.clip.tracks.map(
          (track: IAutoMovieTrack): IAutoMovieTrack => ({
            ...track,
            times: track.times.map(
              (time: number): number => time + job.action.start,
            ),
          }),
        ),
      });
      events.push(
        ...result.events.map(
          (event: IAutoMovieInteractionEvent): IAutoMovieInteractionEvent => ({
            ...event,
            actionIndex: job.index,
          }),
        ),
      );
      if (result.react !== null) {
        plan.stageActions.push(result.react);
        plan.stageActionPaths.push(`${context.base}[${job.index}].onHit`);
      }
    }
    return { clips, events };
  }

  /**
   * Bake the position, aim and optional switching of a practical light from a
   * prop's existing motion. Darius Khondji describes using the actors'
   * flashlights as visible sources in [American Cinematographer's account of
   * Seven](https://theasc.com/article/seven-cinematography-khondji-fincher/).
   *
   * Place the emitter at each requested instant using the same shot-local
   * object-motion sampler as baked prop placement. Translation, rotation and
   * scale inherit the staged prop values until their respective channels begin.
   * Emit linear position and spot rotation tracks for resolveShotLighting.
   * Alignment is exact at the bake samples and interpolated between samples.
   * Intensity switches at exact interval boundaries independently of frame
   * spacing. A light whose source is a flame carries the flame's flicker
   * instead: one `step` intensity track on the flame's key grid, `I_on · A(t) /
   * Ā` inside `on` and 0 outside, whether or not `on` is given. A moving prop
   * requires explicit sample times. performShot calls this compiler after
   * collecting coupling and authored object clips, then passes the serializable
   * result through the existing shot light-motion path.
   */
  export function compilePracticalLightMotion(
    input: IAutoMovieCompilePracticalLightMotion,
  ): IAutoMovieClip {
    const {
      id,
      duration,
      light,
      prop,
      emitter,
      objectMotions,
      on,
    }: typeof input = input;
    if (light.type !== "point" && light.type !== "spot")
      throw new Error("a practical light must be a point or spot");
    if (duration <= 0)
      throw new Error("practical light duration must be positive");
    if (light.intensity < 0)
      throw new Error("practical light intensity must be nonnegative");
    if (
      on !== undefined &&
      (0 > on.start || on.start >= on.end || on.end > duration)
    )
      throw new Error(
        "practical light interval must satisfy 0 <= start < end <= duration",
      );

    const propClips: IAutoMovieClip[] = (objectMotions ?? []).filter(
      (clip: IAutoMovieClip): boolean =>
        clip.tracks.some(
          (track: IAutoMovieTrack): boolean =>
            track.channel.kind === "node" &&
            track.channel.node === prop.id &&
            track.channel.path !== "weights",
        ),
    );
    if (propClips.length > 0 && !input.sampleTimes?.length)
      throw new Error(
        "practical light sample times are required for a moving prop",
      );

    const times: number[] = [
      ...new Set([
        0,
        duration,
        ...(input.sampleTimes ?? []),
        ...(on === undefined ? [] : [on.start, on.end]),
      ]),
    ];
    if (times.some((time: number): boolean => 0 > time || time > duration))
      throw new Error("practical light sample times must lie in [0, duration]");
    times.sort((a: number, b: number): number => a - b);

    // Preserve emitter roll while adapting spot forward. Positive scale can tilt the beam.
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      emitter.frame.rotation,
      EMITTER_FORWARD,
    );
    const emitterRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(
        emitter.frame.rotation,
        AutoMovieEngineKinematics.aimRotation(SPOT_FORWARD, EMITTER_FORWARD),
      );
    const positions: number[] = [];
    const rotations: number[] = [];
    for (const time of times) {
      const world: IAutoMovieTransform = practicalPropWorld(
        prop,
        propClips,
        time,
      );
      const position: IAutoMovieVector3 = placeTransformedPoint(
        world,
        emitter.frame.translation,
      );
      positions.push(position.x, position.y, position.z);
      if (light.type === "spot") {
        const scaled: IAutoMovieVector3 = {
          x: forward.x * world.scale.x,
          y: forward.y * world.scale.y,
          z: forward.z * world.scale.z,
        };
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              world.rotation,
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineKinematics.aimRotation(forward, scaled),
                emitterRotation,
              ),
            ),
          );
        rotations.push(rotation.x, rotation.y, rotation.z, rotation.w);
      }
    }

    const tracks: IAutoMovieTrack[] = [
      practicalTrack(light.id, "position", times, positions, "linear"),
    ];
    if (light.type === "spot")
      tracks.push(
        practicalTrack(light.id, "rotation", times, rotations, "linear"),
      );
    if (input.flicker !== undefined) {
      // The flame's own grid carries the flicker and the switching together.
      const { times: keys, areas, inside, mean } = input.flicker;
      tracks.push(
        practicalTrack(
          light.id,
          "intensity",
          keys,
          areas.map((area: number, index: number): number =>
            inside[index] ? (light.intensity * area) / mean : 0,
          ),
          "step",
        ),
      );
    } else if (on !== undefined) {
      const { start, end }: typeof on = on;
      tracks.push(
        practicalTrack(
          light.id,
          "intensity",
          start === 0 ? [0, end] : [0, start, end],
          start === 0 ? [light.intensity, 0] : [0, light.intensity, 0],
          "step",
        ),
      );
    }
    return { id, name: null, duration, loop: false, tracks };
  }

  /**
   * A model's rest-pose box in model space: the axis-aligned range, in metres,
   * of its portable part geometry, on all three axes. External asset bytes are
   * not opened here, so proxy parts do not establish the imported asset's pixel
   * extent.
   *
   * Every vertex is placed the way the renderer places it: by its part's own
   * transform through {@link placeTransformedPoint}, then by the rest frame of
   * the bone the part rides, or left in model space when it rides none. The
   * canonical geometry realizer supplies primitive and bicubic recipe vertices,
   * retaining finite partial output, so framing does not reject an otherwise
   * displayable recipe. A trailing partial `x, y, z` triple in a mesh is
   * ignored.
   *
   * {@link computeModelRestExtentY} is this box read on the vertical axis. The
   * horizontal half is what a subject wider than it is tall is framed and
   * graded from: a 60 m facade authored outward from its element origin has a
   * drawn box of `x 0…60, y 0…24, z −1…1`, where the vertical read alone
   * reports `y 0…24`.
   *
   * Returns null when no part has a vertex, leaving the caller's own fallback
   * in charge rather than inventing an extent. Throws, through
   * {@link skeletonRestFrames}, when the model's skeleton is malformed.
   */
  export function computeModelRestExtent(
    model: IAutoMovieModel,
  ): IAutoMovieComputeModelRestExtent.IResult {
    return modelRestPartsExtent(modelRestParts(model));
  }

  /**
   * A model's rest-pose vertical extent in model space, in metres: the model-Y
   * range of the supplied portable part geometry or registered collision
   * proxy.
   *
   * This is the subject height the framing grammar needs, and the reason it is
   * not {@link computeRestHeight}. A rig stops at the joints animation requires
   * and the figure does not: the generated `stickman` has no foot bone and no
   * head-top bone, so its joint span is 0.680 of the declared height, and a
   * `full` shot solved from that number shows an actor from the shins up.
   *
   * Returns null when the model has no vertex to measure, leaving the caller's
   * own fallback in charge rather than inventing a height, and throws when the
   * model's skeleton is malformed, both as {@link computeModelRestExtent} does.
   */
  export function computeModelRestExtentY(
    model: IAutoMovieModel,
  ): IAutoMovieComputeModelRestExtentY.IResult {
    const extent: IComputeModelRestExtentYExtent | null =
      computeModelRestExtent(model);
    return extent === null ? null : { min: extent.min.y, max: extent.max.y };
  }

  /**
   * A skeleton's rest-pose joint span in metres: the model-Y distance between
   * its lowest and highest joint once every bone's rest transform is composed
   * down the parent chain.
   *
   * This is the span between the extreme joints, which is not the subject's
   * height. A rig ends at the joints it needs for animation, and geometry
   * continues past them at both ends: the generated `stickman` puts its highest
   * joint at 0.92 of the declared height and its lowest at 0.24, so this
   * returns 0.680 of the real figure, and framing solved from it crops an
   * actor's head. {@link computeModelRestExtentY} measures supplied portable
   * parts or their proxy; the framing passes read this only when a node's model
   * measured nothing.
   *
   * Returns 0 for a skeleton with no bones, and throws, through
   * {@link skeletonRestFrames}, when a bone is duplicated, a parent is missing,
   * or the parent links cycle.
   */
  export function computeRestHeight(skeleton: IAutoMovieSkeleton): number {
    if (skeleton.bones.length === 0) return 0;
    const frames: ReadonlyMap<
      AutoMovieHumanoidBone,
      Pick<IAutoMovieTransform, "translation" | "rotation">
    > = skeletonRestFrames(skeleton);
    let min: number = Infinity;
    let max: number = -Infinity;
    for (const frame of frames.values()) {
      const y: number = frame.translation.y;
      if (y < min) min = y;
      if (y > max) max = y;
    }
    return max - min;
  }

  /**
   * Prepare world passage bounds once and return a read-only intrusion query.
   *
   * Openings use the fill model's rest-pose part boxes; absent models or
   * unresolved placement chains are omitted. A held model without vertices
   * inherits builtPlacedPartBoxes' zero-size fallback at the staged fill
   * element's world origin. Connector route segments widen to their greatest
   * section width and clearance height at endpoints and internal section
   * stations, giving an outer axis-aligned corridor bound. Strict interior
   * overlap preserves touching as nonblocking. Results list openings then
   * connectors in declaration order.
   *
   * The environment must remain unchanged while the query is retained. The prop
   * registry validator creates one query per environment only for its current
   * synchronous call; a one-off caller uses propBlockedPassages instead.
   */
  export function createPropPassageBlocker(
    environment: IAutoMovieBuiltEnvironment,
  ): (bounds: IAutoMoviePropBox) => IAutoMoviePassageBlockage[] {
    const restMatrix: (id: string) => number[] | null =
      builtElementRestMatrices(environment);
    // First declaration wins, as a lookup by `find` would: duplicate ids are a
    // contradiction `validateBuiltEnvironment` refuses, not one to re-decide here.
    const elements: Map<string, IAutoMovieBuiltElement> = new Map();
    for (const element of environment.elements)
      if (!elements.has(element.id)) elements.set(element.id, element);
    const models: Map<string, IAutoMovieModel> = new Map();
    for (const model of environment.models)
      if (!models.has(model.id)) models.set(model.id, model);
    const passages: ICreatePropPassageBlockerPassage[] = [];
    for (const opening of environment.openings) {
      if (opening.fill === null) continue;
      const element: IAutoMovieBuiltElement | undefined = elements.get(
        opening.fill,
      );
      const model: IAutoMovieModel | undefined =
        element === undefined || element.model === null
          ? undefined
          : models.get(element.model);
      const matrix: number[] | null = restMatrix(opening.fill);
      if (model === undefined || matrix === null) continue;
      const reveal: IAutoMoviePropBox = unionSubjectBoxes(
        AutoMovieEngineBuiltEnvironment.placedPartBoxes(model, matrix),
      )!;
      passages.push({ kind: "opening", id: opening.id, bounds: [reveal] });
    }
    for (const connector of environment.connectors)
      passages.push({
        kind: "connector",
        id: connector.id,
        bounds: connectorCorridors(connector),
      });
    return (bounds: IAutoMoviePropBox): IAutoMoviePassageBlockage[] => {
      const blocked: IAutoMoviePassageBlockage[] = [];
      for (const passage of passages)
        if (
          passage.bounds.some((corridor: IAutoMoviePropBox): boolean =>
            propBoundsOverlap(bounds, corridor),
          )
        )
          blocked.push({ kind: passage.kind, id: passage.id });
      return blocked;
    };
  }

  /**
   * Build the subject reader one {@link realizeShotContract} call grades
   * through.
   *
   * The compiled scene nodes, models, formations, shot performances, motions
   * and world landmarks are each indexed once by id, keeping the first record
   * of a repeated id. Three results are cached for the life of the reader
   * because the grade asks for them repeatedly with identical inputs: the
   * object-motion channels sampled at one shot-local second, shared by every
   * node placed at that second; a node subject's model-space extent, which
   * walks its model's rest geometry; and a formation's member extent. The
   * caller must keep compiled artifacts, world landmarks and fallback rig
   * lookup answers stable for this one grading call. This reader is not a live
   * view across edits; changed inputs require a new reader.
   *
   * @param props The grading inputs; read, never mutated.
   * @returns A reader over `props` that holds its indexes and caches until the
   *   caller drops it.
   */
  export function createShotContractSubjectReader(
    props: IAutoMovieRealizeShotContractProps,
  ): IAutoMovieShotContractSubjectReader {
    const compiled: IAutoMovieRealizeShotContractProps["compiled"] =
      props.compiled;
    const nodes: ReadonlyMap<string, IAutoMovieSceneNode> = indexFirst(
      compiled.scene.nodes,
      (node: IAutoMovieSceneNode): string => node.id,
    );
    const models: ReadonlyMap<string, IAutoMovieModel> = indexFirst(
      compiled.models ?? [],
      (model: IAutoMovieModel): string => model.id,
    );
    const formations: ReadonlyMap<string, IAutoMovieCompiledFormation> =
      indexFirst(
        compiled.formations ?? [],
        (formation: IAutoMovieCompiledFormation): string => formation.id,
      );
    const performances: ReadonlyMap<string, IAutoMovieShotPerformance> =
      indexFirst(
        compiled.shot.performances,
        (performance: IAutoMovieShotPerformance): string => performance.node,
      );
    const motions: ReadonlyMap<string, IAutoMovieMotion> = indexFirst(
      compiled.motions,
      (motion: IAutoMovieMotion): string => motion.id,
    );
    const landmarks: ReadonlyMap<string, IAutoMovieWorldLandmark> = indexFirst(
      props.world?.landmarks ?? [],
      (landmark: IAutoMovieWorldLandmark): string => landmark.id,
    );

    const objectChannels: Map<
      number,
      Map<string, IAutoMovieSampledChannel>
    > = new Map();
    function objectChannelsAt(
      time: number,
    ): Map<string, IAutoMovieSampledChannel> {
      const cached: Map<string, IAutoMovieSampledChannel> | undefined =
        objectChannels.get(time);
      if (cached !== undefined) return cached;
      const sampled: Map<string, IAutoMovieSampledChannel> = AutoMovieEngineSequence.sampleClipSequence(
        compiled.shot.objectMotions,
        time,
      );
      objectChannels.set(time, sampled);
      return sampled;
    }

    function skeleton(node: IAutoMovieSceneNode): IAutoMovieSkeleton | null {
      const model: IAutoMovieModel | undefined = models.get(node.model);
      return model === undefined
        ? (props.skeleton?.(node.id) ?? null)
        : model.skeleton;
    }

    function poseAt(node: IAutoMovieSceneNode, time: number): IAutoMoviePose {
      const performance: IAutoMovieShotPerformance | undefined = performances.get(
        node.id,
      );
      const rig: IAutoMovieSkeleton | null = skeleton(node);
      if (rig === null) throw new Error(`node "${node.id}" has no skeleton`);
      const motionId: string | null =
        performance === undefined ? node.motion : performance.motion;
      if (motionId === null)
        return node.pose ?? { skeleton: rig.id, root: null, joints: [] };
      const motion: IAutoMovieMotion | undefined = motions.get(motionId);
      if (motion === undefined) throw new Error(`motion "${motionId}" is absent`);
      return AutoMovieEngineMotionSampling.samplePose(
        motion,
        performance === undefined
          ? time
          : Math.max(0, time - performance.startOffset),
      );
    }

    function transformAt(actor: string, time: number): IAutoMovieTransform {
      const node: IAutoMovieSceneNode | undefined = nodes.get(actor);
      if (node === undefined) throw new Error(`node "${actor}" is absent`);
      const pose: IAutoMoviePose | null =
        skeleton(node) === null ? null : poseAt(node, time);
      const sampled: Map<string, IAutoMovieSampledChannel> =
        objectChannelsAt(time);
      function channel(
        path: "translation" | "rotation" | "scale",
      ): number[] | undefined {
        return sampled.get(AutoMovieEngineResolve.channelKey({ kind: "node", node: actor, path }))
          ?.value;
      }
      const translation: number[] | undefined = channel("translation");
      const rotation: number[] | undefined = channel("rotation");
      const scale: number[] | undefined = channel("scale");
      const placed: IAutoMovieTransform = {
        translation:
          translation === undefined
            ? node.transform.translation
            : { x: translation[0]!, y: translation[1]!, z: translation[2]! },
        rotation:
          rotation === undefined
            ? node.transform.rotation
            : {
                x: rotation[0]!,
                y: rotation[1]!,
                z: rotation[2]!,
                w: rotation[3]!,
              },
        scale:
          scale === undefined
            ? node.transform.scale
            : { x: scale[0]!, y: scale[1]!, z: scale[2]! },
      };
      return pose === null || pose.root === null
        ? placed
        : foldRoot(placed, { ...pose.root, scale: IDENTITY_SCALE });
    }

    function spatialAt(
      selector: IAutoMovieShotSpatialSelector,
      time: number,
    ): IAutoMovieVector3 {
      if (selector.kind === "point") return selector.position;
      if (selector.kind === "landmark") {
        const landmark: IAutoMovieWorldLandmark | undefined = landmarks.get(
          selector.id,
        );
        if (landmark === undefined)
          throw new Error(`landmark "${selector.id}" is absent`);
        return landmark.position;
      }
      if (selector.kind === "node")
        return transformAt(selector.id, time).translation;
      const formation: IAutoMovieCompiledFormation | undefined = formations.get(
        selector.id,
      );
      if (formation === undefined)
        throw new Error(`formation "${selector.id}" has no slots`);
      return AutoMovieEnginePopulationFormation.transformFormationPoint(
        formation.centroid,
        formation.anchor,
        AutoMovieEnginePopulationFormation.sampleFormationMotion(
          compiled.formationMotions ?? [],
          formation.id,
          time,
        ),
        formation.facingDeg,
      );
    }

    const nodeExtents: Map<string, IAutoMovieSubjectBox> = new Map();
    function nodeExtent(subject: string): IAutoMovieSubjectBox {
      const cached: IAutoMovieSubjectBox | undefined = nodeExtents.get(subject);
      if (cached !== undefined) return cached;
      const node: IAutoMovieSceneNode | undefined = nodes.get(subject);
      const model: IAutoMovieModel | undefined =
        node === undefined ? undefined : models.get(node.model);
      const rig: IAutoMovieSkeleton | null =
        node === undefined ? null : skeleton(node);
      // A rig span and the stand-in height are both measured from the
      // placement itself: neither states a floor or a width, so neither may
      // invent one.
      const extent: IAutoMovieSubjectBox = nodeSubjectExtent(
        model === undefined ? null : computeModelRestExtent(model),
        rig === null ? null : computeRestHeight(rig),
      );
      nodeExtents.set(subject, extent);
      return extent;
    }

    const memberExtents: Map<
      string,
      ICreateShotContractSubjectReaderMemberExtentsEntry
    > = new Map();
    function memberExtent(
      formation: IAutoMovieCompiledFormation,
    ): ICreateShotContractSubjectReaderMemberExtentResult {
      const cached: ICreateShotContractSubjectReaderCached | undefined =
        memberExtents.get(formation.id);
      if (cached !== undefined) return cached;
      const extent: ICreateShotContractSubjectReaderExtent =
        formationMemberExtent(formation, compiled.models);
      memberExtents.set(formation.id, extent);
      return extent;
    }

    return {
      node: (id: string): IAutoMovieSceneNode | undefined => nodes.get(id),
      formation: (id: string): IAutoMovieCompiledFormation | undefined =>
        formations.get(id),
      performance: (node: string): IAutoMovieShotPerformance | undefined =>
        performances.get(node),
      skeleton,
      poseAt,
      spatialAt,
      placementAt: (subject: string, time: number): IAutoMovieTransform =>
        props.formations.has(subject)
          ? {
              translation: spatialAt({ kind: "formation", id: subject }, time),
              rotation: IDENTITY_ROTATION,
              scale: IDENTITY_SCALE,
            }
          : transformAt(subject, time),
      subjectBox: (
        subject: string,
        placement: IAutoMovieTransform,
        time: number,
      ): IAutoMovieSubjectBox => {
        const formation: IAutoMovieCompiledFormation | undefined =
          props.formations.has(subject) ? formations.get(subject) : undefined;
        return formation === undefined
          ? nodeSubjectBox(placement, nodeExtent(subject))
          : formationSubjectBox({
              formation,
              motions: compiled.formationMotions ?? [],
              member: memberExtent(formation),
              seconds: time,
            });
      },
    };
  }

  /**
   * The ASSEMBLE consumer: fold the editor's cut-list into an
   * {@link IAutoMovieSequence} over the shots the pipeline actually built, or
   * return every violation at once.
   *
   * The layout gates are editorial arithmetic. Built shot ids are unique; the
   * frame rate is positive; there is at least one entry; every entry names a
   * built shot whose duration is positive; a trim has a finite positive
   * duration and a finite start, and lies inside `[0, shot.duration]`; the
   * entry rate is positive with a representable positive output span; the first
   * entry has no transition; and a transition is finite and positive, no longer
   * than either neighbour's played span, and does not overlap the previous
   * entry's own incoming transition inside that entry. An event trim resolves
   * two exact, uniquely occurring built shot events to the same numeric source
   * span before these checks. Pacing and continuity rationale stay prose.
   *
   * `runtime` is in seconds: the sum of each entry's played output span
   * (retained source duration divided by the entry rate) minus each
   * transition's duration, since a transition overlaps the previous entry's
   * tail. An unrepresentable runtime is refused at entries. Each event
   * requirement addresses one playback entry and must match one built shot
   * interaction event after trim and seam ownership. Prop requirements compare
   * sampled object-motion channels on the two retained sides of hard cuts.
   * Requirement lists and records are checked before their fields are read. The
   * sequence copies the plan's id, name, frame rate and entries in order,
   * borrowing numeric trim and transition objects, lowering event trims with
   * exact source ends, and recording only nondefault playback rates.
   */
  export function cutSequence(
    assemble: IAutoMovieEditPlan,
    shots: IAutoMovieShot[],
  ): IAutoMovieCut {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const byId: Map<string, IBuiltShot> = new Map();
    shots.forEach((shot: IAutoMovieShot, index: number): void => {
      const existing: IBuiltShot | undefined = byId.get(shot.id);
      if (existing !== undefined) {
        out.push(
          "type",
          `$shots[${index}].id`,
          `shot id "${shot.id}" is duplicated; first declared at $shots[${existing.index}].id`,
          shot.id,
        );
        return;
      }
      byId.set(shot.id, { shot, index });
    });

    if (assemble.fps <= 0)
      out.push(
        "range",
        "$input.fps",
        `frame rate must be > 0, but was ${assemble.fps}`,
        assemble.fps,
      );
    if (assemble.entries.length === 0)
      out.push(
        "type",
        "$input.entries",
        "a film must contain at least one shot",
        assemble.entries,
      );
    for (let index: number = 0; index < assemble.entries.length; index++)
      if (assemble.entries[index] === undefined)
        out.push(
          "type",
          `$input.entries[${index}]`,
          "every edit entry must name one built shot; an entry is absent",
          undefined,
        );

    /*
     * Index each symbolically trimmed shot only on its first use.
     */
    const eventTimesByShot: Map<string, Map<string, number | null>> = new Map();

    /*
     * Resolve one exact id, reporting absent, repeated and invalid bounds
     * individually.
     */
    function resolveEventBound(
      times: Map<string, number | null>,
      shot: IAutoMovieShot,
      id: string,
      path: string,
    ): number | undefined {
      const time: number | null | undefined = times.get(id);
      if (time === undefined || time === null) {
        out.push(
          "type",
          path,
          `trim event "${id}" must match exactly once in shot "${shot.id}"`,
          id,
        );
        return undefined;
      }
      if (time < 0 || time > shot.duration) {
        out.push(
          "range",
          path,
          `trim event "${id}" must have a time inside shot "${shot.id}" [0, ${shot.duration}]`,
          time,
        );
        return undefined;
      }
      return time;
    }

    /*
     * Lower ordered, admitted event times without reconstructing an end beyond
     * the source event.
     */
    function trimBetweenEvents(start: number, end: number): IAutoMovieTrim {
      let duration: number = end - start;
      // The rounded difference overshoots. Its binary64 predecessor is the
      // largest smaller duration and brings the reconstructed end in bounds.
      if (start + duration > end) duration = adjacentFloat64(duration, false);
      return { start, duration };
    }

    /*
     * Store lowered source spans for the ordinary playback entries.
     */
    const trims: (IAutoMovieTrim | null)[] = [];
    const exactSourceEnds: Map<number, number> = new Map();
    let runtime: number = 0;
    let previousPlayed: number | null = null;
    let previousIncomingTransition: number = 0;
    assemble.entries.forEach(
      (entry: IAutoMovieEditPlan["entries"][number], i: number): void => {
        const found: IBuiltShot | undefined = byId.get(entry.shot);
        if (found === undefined) {
          out.push(
            "type",
            `$input.entries[${i}].shot`,
            `entry must reference a built shot, but "${entry.shot}" was never performed`,
            entry.shot,
          );
          previousPlayed = null;
          previousIncomingTransition = 0;
          return;
        }
        const shot: IAutoMovieShot = found.shot;
        const shotIndex: number = found.index;
        const validShotDuration: boolean = shot.duration > 0;
        if (!validShotDuration)
          out.push(
            "range",
            `$shots[${shotIndex}].duration`,
            `referenced shot "${shot.id}" duration must be > 0 seconds, but was ${shot.duration}`,
            shot.duration,
          );
        let played: number = shot.duration;
        let validPlayedSpan: boolean = validShotDuration;
        let incomingTransition: number = 0;
        let trim: IAutoMovieTrim | null = entry.trim;
        const bounds: IAutoMovieEditPlan["entries"][number]["trimByEvents"] =
          entry.trimByEvents;
        if (bounds !== undefined) {
          const path: string = `$input.entries[${i}].trimByEvents`;
          if (trim !== null) {
            validPlayedSpan = false;
            out.push(
              "type",
              path,
              "event trim requires numeric trim to be null",
              bounds,
            );
          } else if (validShotDuration) {
            let times: Map<string, number | null> | undefined =
              eventTimesByShot.get(shot.id);
            if (times === undefined) {
              times = new Map();
              for (const event of shot.events ?? [])
                times.set(event.id, times.has(event.id) ? null : event.time);
              eventTimesByShot.set(shot.id, times);
            }
            const start: number | undefined = resolveEventBound(
              times,
              shot,
              bounds.startEvent,
              `${path}.startEvent`,
            );
            const end: number | undefined = resolveEventBound(
              times,
              shot,
              bounds.endEvent,
              `${path}.endEvent`,
            );
            if (start === undefined || end === undefined) validPlayedSpan = false;
            else if (end <= start) {
              validPlayedSpan = false;
              out.push(
                "range",
                path,
                "the trim end event must follow the start event",
                bounds,
              );
            } else {
              trim = trimBetweenEvents(start, end);
              exactSourceEnds.set(i, end);
            }
          }
        }
        trims[i] = trim;
        if (trim !== null && (bounds === undefined || validPlayedSpan)) {
          const start: number = trim.start;
          const duration: number = trim.duration;
          if (duration <= 0) {
            validPlayedSpan = false;
            out.push(
              "range",
              `$input.entries[${i}].trim.duration`,
              `trim duration must be > 0 seconds, but was ${duration}`,
              duration,
            );
          } else if (
            validShotDuration &&
            (start < 0 || start + duration > shot.duration)
          ) {
            validPlayedSpan = false;
            out.push(
              "range",
              `$input.entries[${i}].trim`,
              `trim [${start}, ${start + duration}] must lie inside shot "${shot.id}" [0, ${shot.duration}]`,
              trim,
              Math.max(-start, start + duration - shot.duration),
            );
          } else played = duration;
        }
        const playbackRate: number =
          entry.playbackRate === undefined ? 1 : entry.playbackRate;
        if (playbackRate <= 0) {
          validPlayedSpan = false;
          out.push(
            "range",
            `$input.entries[${i}].playbackRate`,
            `playback rate must be positive, but was ${playbackRate}`,
            playbackRate,
          );
        } else if (validPlayedSpan && playbackRate !== 1) {
          const start: number = runtime - (entry.transition?.duration ?? 0);
          played /= playbackRate;
          const end: number = start + played;
          if (played <= 0 || overflowsBinary64(played)) {
            validPlayedSpan = false;
            out.push(
              "range",
              `$input.entries[${i}].playbackRate`,
              "the playback rate must produce a positive output duration that does not overflow binary64",
              playbackRate,
            );
          } else if (end <= start) {
            validPlayedSpan = false;
            out.push(
              "range",
              `$input.entries[${i}].playbackRate`,
              "the output span is too short to advance the output clock",
              playbackRate,
            );
          }
        }
        if (entry.transition !== null) {
          if (i === 0)
            out.push(
              "type",
              `$input.entries[0].transition`,
              "the first entry has nothing to transition from",
              entry.transition,
            );
          else if (entry.transition.duration <= 0)
            out.push(
              "range",
              `$input.entries[${i}].transition.duration`,
              `transition duration must be > 0 seconds, but was ${entry.transition.duration}`,
              entry.transition.duration,
            );
          else if (validPlayedSpan && entry.transition.duration > played)
            out.push(
              "range",
              `$input.entries[${i}].transition.duration`,
              `transition (${entry.transition.duration}s) must not outlast the entry's played span (${played}s)`,
              entry.transition.duration,
              entry.transition.duration - played,
            );
          else if (
            previousPlayed !== null &&
            entry.transition.duration > previousPlayed
          )
            out.push(
              "range",
              `$input.entries[${i}].transition.duration`,
              `transition (${entry.transition.duration}s) must not outlast the previous entry's played span (${previousPlayed}s)`,
              entry.transition.duration,
              entry.transition.duration - previousPlayed,
            );
          else if (
            previousPlayed !== null &&
            previousIncomingTransition + entry.transition.duration >
              previousPlayed
          )
            out.push(
              "range",
              `$input.entries[${i}].transition.duration`,
              `adjacent transitions (${previousIncomingTransition}s + ${entry.transition.duration}s) must not overlap inside the previous entry's played span (${previousPlayed}s)`,
              entry.transition.duration,
              previousIncomingTransition +
                entry.transition.duration -
                previousPlayed,
            );
          else {
            runtime -= entry.transition.duration;
            incomingTransition = entry.transition.duration;
          }
        }
        runtime += played;
        previousPlayed = validPlayedSpan ? played : null;
        previousIncomingTransition = validPlayedSpan ? incomingTransition : 0;
      },
    );

    if (out.items.length > 0) return { success: false, violations: out.items };

    const sequence: IAutoMovieSequence = {
      id: assemble.sequence.id,
      name: assemble.sequence.name,
      shots: assemble.entries.map(
        (
          entry: IAutoMovieEditPlan["entries"][number],
          index: number,
        ): IAutoMovieSequenceEntry => ({
          shot: entry.shot,
          trim: trims[index]!,
          ...(exactSourceEnds.has(index)
            ? { exactSourceEnd: exactSourceEnds.get(index)! }
            : {}),
          transition: entry.transition,
          ...(entry.playbackRate === undefined || entry.playbackRate === 1
            ? {}
            : { playbackRate: entry.playbackRate }),
        }),
      ),
      fps: assemble.fps,
    };

    const requiredEvents: readonly RequiredEvent[] | undefined =
      assemble.requiredEvents;
    if (requiredEvents !== undefined && requiredEvents.length > 0) {
      const counts: Map<number, Map<string, number>> = new Map();
      for (const event of sequenceEventTimeline(sequence, shots)) {
        const entryCounts: Map<string, number> =
          counts.get(event.entry) ?? new Map();
        entryCounts.set(event.id, (entryCounts.get(event.id) ?? 0) + 1);
        counts.set(event.entry, entryCounts);
      }
      for (let index: number = 0; index < requiredEvents.length; index++) {
        const requirement: RequiredEvent = requiredEvents[index]!;
        const path: string = `$input.requiredEvents[${index}]`;
        const validEntry: boolean =
          requirement.entry >= 0 && requirement.entry < sequence.shots.length;
        if (!validEntry)
          out.push(
            "range",
            `${path}.entry`,
            "required event must address a playback entry by zero-based index",
            requirement.entry,
          );
        if (!validEntry) continue;

        const count: number =
          counts.get(requirement.entry)?.get(requirement.event) ?? 0;
        if (count !== 1)
          out.push(
            "type",
            `${path}.event`,
            `entry ${requirement.entry} must retain exactly one event "${requirement.event}", but retains ${count}`,
            count,
          );
      }
    }
    const requiredProps: IAutoMovieEditPlan["requiredPropContinuity"] =
      assemble.requiredPropContinuity;
    if (requiredProps !== undefined && requiredProps.length > 0)
      checkCutPropContinuity(
        sequence,
        requiredProps,
        (id: string): IAutoMovieShot => byId.get(id)!.shot,
        out,
      );
    if (out.items.length > 0) return { success: false, violations: out.items };
    return { success: true, sequence, runtime };
  }

  /**
   * Register one coding-agent-authored shot under `id`.
   *
   * Returns a new record of exactly id, scene, contract and build; the id
   * argument is authoritative and extra definition fields are dropped. The
   * builder is not called and values are not validated here; compileDefinedShot
   * owns those phases and their structured diagnostics. Reading definition
   * fields can invoke author-supplied accessors, so registration does not
   * sandbox module evaluation. The contract and builder are shared by
   * reference.
   */
  export function defineShot<Context>(
    id: string,
    definition: IAutoMovieShotDefinition<Context>,
  ): IAutoMovieDefinedShot<Context> {
    return {
      id,
      scene: definition.scene,
      contract: definition.contract,
      build: definition.build,
    };
  }

  /**
   * Validate one delivery crop and restate it in the uncropped frame's
   * normalized device coordinates.
   *
   * An omitted crop is the whole gate. A malformed one throws the `RangeError`
   * of {@link resolveDeliveryCrop} rather than being clamped, so a frustum test
   * never silently clips against a window nobody could deliver.
   *
   * @param crop The delivery crop, or `undefined` for the whole gate.
   * @returns A new NDC restatement of the crop.
   */
  export function deliveryCropNdc(
    crop: IAutoMovieDeliveryCrop | undefined,
  ): IAutoMovieDeliveryCropNdc {
    const resolved: IAutoMovieDeliveryCrop = resolveAutoMovieDeliveryCrop(crop);
    return {
      left: 2 * resolved.left - 1,
      right: 2 * resolved.right - 1,
      top: 1 - 2 * resolved.top,
      bottom: 1 - 2 * resolved.bottom,
      width: resolved.right - resolved.left,
      height: resolved.bottom - resolved.top,
      whole:
        resolved.left === 0 &&
        resolved.top === 0 &&
        resolved.right === 1 &&
        resolved.bottom === 1,
    };
  }

  /**
   * Whether two production frame rates are the same rate, compared by their
   * reduced integer identity, so `30`, `30/1` and `60/2` are equal while `30`
   * and `30000/1001` are not.
   *
   * Throws, through {@link canonicalProductionFrameRate}, when either rate is
   * not a positive safe integer or a pair of positive safe-integer terms.
   */
  export function equalProductionFrameRates(
    left: number | IAutoMovieProductionFrameRate,
    right: number | IAutoMovieProductionFrameRate,
  ): boolean {
    const canonicalLeft: IAutoMovieProductionFrameRate =
      canonicalProductionFrameRate(left);
    const canonicalRight: IAutoMovieProductionFrameRate =
      canonicalProductionFrameRate(right);
    return (
      canonicalLeft.numerator === canonicalRight.numerator &&
      canonicalLeft.denominator === canonicalRight.denominator
    );
  }

  /**
   * Measure the largest gap between adjacent representable depths that a
   * camera's standard perspective depth buffer leaves inside one required
   * camera-space range, and judge it against an authored maximum.
   *
   * With `levels = 2^bits - 1`, a depth `z` lies at `q(z) * levels` in code
   * units, where `q(z) = (1/near - 1/z) / (1/near - 1/far)`, and the code `k`
   * decodes to `1 / (1/near - (k/levels) * (1/near - 1/far))`. The gap between
   * adjacent codes grows with depth, so the widest cell the closed range
   * `[requiredNear, requiredFar]` touches is the one ending at, or containing,
   * `requiredFar`: codes `ceil(q(requiredFar) * levels) - 1` and that ceiling.
   * A range that ends exactly on `near` needs only code 0, which decodes
   * exactly, so it reports codes 0 and 0 and a step of 0.
   *
   * The report echoes every input, and its `status` is `invalid` for an absent
   * clip range, required range or constraint, a negative time, a clip range
   * that is not `0 < near < far`, an inverted required range, a bit depth that
   * is not a positive integer whose level count is a safe integer, a maximum
   * step that is not positive, or arithmetic that overflows binary64 or yields
   * a negative step; `outside-clipping-range` when the required range leaves
   * `[near, far]`; and otherwise `satisfied` when the step is at most the
   * maximum, equality included, else `insufficient-precision`. Only `satisfied`
   * sets `passed`.
   */
  export function evaluateAutoMovieCameraDepthPrecision(
    props: IAutoMovieEvaluateCameraDepthPrecision.IProps,
  ): IAutoMovieCameraDepthPrecisionReport {
    const base: Omit<
      IAutoMovieCameraDepthPrecisionReport,
      "lowerCode" | "upperCode" | "measuredStepMeters" | "status" | "passed"
    > = {
      camera: props.camera,
      time: props.time,
      metric: "maximum-adjacent-depth-step",
      unit: "meters",
      near: props.near,
      far: props.far,
      requiredNear: props.requiredNear,
      requiredFar: props.requiredFar,
      minimumDepthBits: props.constraint?.minimumDepthBits ?? null,
      maximumStepMeters: props.constraint?.maximumStepMeters ?? null,
    };
    function unmeasured(
      status: "invalid" | "outside-clipping-range",
    ): IAutoMovieCameraDepthPrecisionReport {
      return {
        ...base,
        lowerCode: null,
        upperCode: null,
        measuredStepMeters: null,
        status,
        passed: false,
      };
    }
    const { near, far, requiredNear, requiredFar, constraint } = props;
    if (
      near === null ||
      far === null ||
      requiredNear === null ||
      requiredFar === null ||
      constraint === null
    )
      return unmeasured("invalid");
    const levels: number = 2 ** constraint.minimumDepthBits - 1;
    if (
      props.time < 0 ||
      near <= 0 ||
      far <= near ||
      requiredNear > requiredFar ||
      !Number.isInteger(constraint.minimumDepthBits) ||
      constraint.minimumDepthBits <= 0 ||
      constraint.maximumStepMeters <= 0 ||
      levels > Number.MAX_SAFE_INTEGER
    )
      return unmeasured("invalid");
    if (requiredNear < near || requiredFar > far)
      return unmeasured("outside-clipping-range");
    const reciprocalNear: number = 1 / near;
    // A near plane this close to zero has a reciprocal past the largest double.
    if (overflowsBinary64(reciprocalNear)) return unmeasured("invalid");
    const reciprocalSpan: number = reciprocalNear - 1 / far;
    const normalized: number =
      (reciprocalNear - 1 / requiredFar) / reciprocalSpan;
    const upperCode: number = Math.ceil(
      Math.min(1, Math.max(0, normalized)) * levels,
    );
    const lowerCode: number = Math.max(0, upperCode - 1);
    function depthAtCode(code: number): number {
      return 1 / (reciprocalNear - (code / levels) * reciprocalSpan);
    }
    const upperDepth: number = depthAtCode(upperCode);
    const lowerDepth: number = depthAtCode(lowerCode);
    if (overflowsBinary64(upperDepth) || overflowsBinary64(lowerDepth))
      return unmeasured("invalid");
    const measuredStepMeters: number = upperDepth - lowerDepth;
    if (measuredStepMeters < 0) return unmeasured("invalid");
    const passed: boolean = measuredStepMeters <= constraint.maximumStepMeters;
    return {
      ...base,
      lowerCode,
      upperCode,
      measuredStepMeters,
      status: passed ? "satisfied" : "insufficient-precision",
      passed,
    };
  }

  /**
   * Measure one cross-shot simultaneity claim on the production story clock.
   *
   * Each addressed event is taken at its realized shot-local time, mapped
   * through its own shot's pin by
   * {@link AutoMovieEngineFilm.autoMovieStoryTime}, and the widest gap between
   * any two resulting story times is compared against the tolerance, inclusive.
   * Nothing here consults the edit: two shots cut minutes apart pass when their
   * pins put the events together, and two adjacent shots fail when their pins
   * do not.
   *
   * The verdict is refusable. An unpinned shot or a missing realization leaves
   * an operand unresolved, and the claim then fails with a summary naming the
   * first such operand and why, because a claim nobody can measure is not a
   * claim that holds. An empty event list fails too. Otherwise the summary
   * names the earliest and latest events, where a tie for latest names the
   * later-listed event so a simultaneous claim quotes two distinct events.
   * Every point is reported in declared order either way.
   */
  export function evaluateAutoMovieStorySync(
    props: IAutoMovieEvaluateStorySync.IProps,
  ): IAutoMovieStorySyncOutcome {
    const entries: IStorySyncEntry[] = props.events.map(
      (entry: { shot: string; event: string }): IStorySyncEntry => {
        const realized: number | null = props.realized(entry.shot, entry.event);
        const localSeconds: number | null = realized === null ? null : realized;
        const pin: IAutoMovieShotStoryTime | null = props.pin(entry.shot);
        const storySeconds: number | null =
          localSeconds === null || pin === null
            ? null
            : pinned(pin, localSeconds);
        return {
          point: {
            shot: entry.shot,
            event: entry.event,
            localSeconds,
            storySeconds,
          },
          reason:
            storySeconds !== null
              ? null
              : localSeconds === null
                ? "that shot has no compiled realization for it"
                : pin === null
                  ? "that shot is not pinned to the production story clock"
                  : "its pinned story time overflows binary64",
        };
      },
    );
    const points: IAutoMovieStorySyncPoint[] = entries.map(
      (entry: IStorySyncEntry): IAutoMovieStorySyncPoint => entry.point,
    );
    const unresolved: IStorySyncEntry | undefined = entries.find(
      (entry: IStorySyncEntry): boolean => entry.reason !== null,
    );
    if (unresolved !== undefined)
      return {
        points,
        spreadSeconds: null,
        toleranceSeconds: props.toleranceSeconds,
        passed: false,
        summary: `event "${unresolved.point.event}" of shot "${unresolved.point.shot}" has no story time: ${unresolved.reason}.`,
      };
    const first: IAutoMovieStorySyncPoint | undefined = points[0];
    if (first === undefined)
      return {
        points,
        spreadSeconds: null,
        toleranceSeconds: props.toleranceSeconds,
        passed: false,
        summary:
          "no event was addressed, so there is no moment to compare on the story clock.",
      };
    // Every point has a story time here: an unresolved one returned above.
    let earliest: IAutoMovieStorySyncPoint = first;
    let latest: IAutoMovieStorySyncPoint = first;
    for (const point of points) {
      if (point.storySeconds! < earliest.storySeconds!) earliest = point;
      if (point.storySeconds! >= latest.storySeconds!) latest = point;
    }
    const spreadSeconds: number = latest.storySeconds! - earliest.storySeconds!;
    const passed: boolean = spreadSeconds <= props.toleranceSeconds;
    return {
      points,
      spreadSeconds,
      toleranceSeconds: props.toleranceSeconds,
      passed,
      summary: `event "${earliest.event}" of shot "${earliest.shot}" at story ${earliest.storySeconds}s and event "${latest.event}" of shot "${latest.shot}" at story ${latest.storySeconds}s are ${spreadSeconds}s apart, ${
        passed ? "within" : "beyond"
      } the ${props.toleranceSeconds}s tolerance.`,
    };
  }

  /**
   * Measure one typed shot-contract predicate in the compiled artifacts at a
   * shot-local second and compare it with its declared value.
   *
   * A `joint-angle` predicate reads the actor's sampled pose: the joint's angle
   * on the named axis, or zero when the pose leaves that joint at rest. A
   * `position` predicate reads one world coordinate of its selector, and a
   * `distance` predicate the Euclidean distance in metres between two
   * selectors. `==` passes within `tolerance` either way, `<=` passes up to
   * `value + tolerance`, and `>=` from `value - tolerance`.
   *
   * A reference the reader cannot resolve, such as an absent node, a rig
   * without the named bone, an uncompiled motion, an absent landmark or an
   * uncompiled formation, records `actual: null` and fails. Any exception
   * during measurement becomes that same failed null result; missing-reference
   * errors are not distinguished from unexpected sampling errors here, so this
   * record alone cannot diagnose the underlying exception. Predicate values,
   * operators and tolerances are caller-admitted data.
   *
   * @param reader The subject reader of the grading call.
   * @param predicate The contract predicate to measure.
   * @param time Shot-local seconds to measure at.
   * @returns The predicate, the measured scalar or `null`, and whether it
   *   passed.
   */
  export function evaluateShotPredicate(
    reader: IAutoMovieShotContractSubjectReader,
    predicate: IAutoMovieShotPredicate,
    time: number,
  ): IAutoMovieCompiledPredicateResult {
    let actual: number | null = null;
    try {
      actual = measure(reader, predicate, time);
    } catch {
      actual = null;
    }
    return {
      predicate,
      actual,
      passed:
        actual !== null &&
        (predicate.operator === "=="
          ? Math.abs(actual - predicate.value) <= predicate.tolerance
          : predicate.operator === "<="
            ? actual <= predicate.value + predicate.tolerance
            : actual >= predicate.value - predicate.tolerance),
    };
  }

  /**
   * The time segment of an interaction event id: shot-local seconds written
   * with `toFixed(6)` formatting, as in `hit:arrow:foe:1.250000`.
   *
   * Fixed precision keeps an id stable across producers that compute the same
   * numeric instant and keeps ordinary shot times readable. Distinct instants
   * in the same rounding bin collide; arbitrarily close instants can straddle a
   * bin boundary. Magnitudes at least 1e21 use exponent notation, and nonfinite
   * inputs retain their standard number spelling.
   */
  export function eventTimeKey(time: number): string {
    return time.toFixed(6);
  }

  /**
   * Fold a sampled pose root into a node's staged placement, giving the world
   * transform the viewer draws the actor's root at.
   *
   * The root is node-local: its translation is placed by the whole staged
   * transform, scale then rotation then translation, and its rotation follows
   * the staged rotation. Root scale is dropped, as Engine FK and the viewer
   * drop it, so the result keeps the staged scale. A null root means
   * the actor stands at its staged base, and `base` itself is returned.
   *
   * The rotation is exact when the staged scale is uniform, which staging gives
   * every actor; under a non-uniform staged scale the drawn root basis is
   * sheared, and the returned rotation and scale are its rotation-then-scale
   * reading.
   */
  export function foldRoot(
    base: IAutoMovieTransform,
    root: IAutoMovieTransform | null,
  ): IAutoMovieTransform {
    if (root === null) return base;
    return {
      translation: placeTransformedPoint(base, root.translation),
      rotation: AutoMovieEngineQuaternion.multiply(base.rotation, root.rotation),
      scale: base.scale,
    };
  }

  /** Admit the generated stand-in rigs against the script's cast declarations. */
  export function forgeCast(
    script: IAutoMovieScript,
    forge: IAutoMovieForgePlan,
  ): IAutoMovieForgedCast {
    return admitForgedCastEntries(script.cast, forge.entries);
  }

  /**
   * The FORGE consumer's object side: accept a prop an agent authored as data
   * (crude primitive proxy, rich meaning: body, affordances, self-declared
   * articulation, D011), returning the spec itself on success or every
   * violation of the contracts below at once. {@link forgeCast} forges the
   * performers; this forges the things they hold, open, and stack.
   *
   * The model contract: `model.id` equals `node` (the staged scene joins on it,
   * as for a forged cast member); `origin` is `"generated"` unless the spec
   * names a `modelRef`, in which case the imported appearance is gated as
   * below; and `skeleton` is `null`, because a riggable actor goes through
   * `forgeCast` and a prop's moving parts are articulation nodes, not bones.
   * `validateModel` covers parts, materials, extents, body and
   * affordances, with paths remapped onto `$input.model`.
   *
   * An imported appearance needs a `modelRef`, origin `"imported"`, a non-null
   * `asset`, and a sealed closure: unique non-blank asset paths with `sha256:`
   * digests of 64 lowercase hex digits, the rigid `gltf-static-v1` profile on
   * the closure and every LOD with no humanoid bones, unique LOD levels whose
   * asset and digest match the sealed ledger, and a `hero` LOD binding the
   * model's own asset. Whether the reference resolves and the digests match
   * bytes on disk is the builder's check, since the engine holds neither the
   * registry nor the files.
   *
   * The articulation contract (when present): at least one joint; joint node
   * ids unique; parents resolving within the declared nodes (`null` is the
   * prop's root) without a cycle; each joint's optional `mesh` naming a part of
   * this prop's own model, and no part claimed by two joints; the binding
   * targeting the declared profile; every `boneMap` value naming a declared
   * node; and every semantic key the profile references
   * ({@link profileSemanticKeys}) mapped. `bindProfile` would throw on the first
   * missing key, so reporting all of them lets one correction round see the
   * whole list, and a spec that passes binds without a throw.
   */
  export function forgeProp(spec: IAutoMoviePropSpec): IAutoMovieForgedProp {
    const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();

    if (spec.model.id !== spec.node)
      out.push(
        "type",
        "$input.model.id",
        `model id must equal the prop node "${spec.node}" (the staged scene joins on it), but was "${spec.model.id}"`,
        spec.model.id,
      );
    const modelRef: string | null = spec.modelRef ?? null;
    if (modelRef === null) {
      if (spec.model.origin !== "generated")
        out.push(
          "type",
          "$input.model.origin",
          `a forged prop's origin must be "generated", but was "${spec.model.origin}"`,
          spec.model.origin,
        );
    } else gateImportedAppearance(spec.model, modelRef, out);
    if (spec.model.skeleton !== null)
      out.push(
        "type",
        "$input.model.skeleton",
        "a prop must be skeleton-less, riggable actors go through forgeCast; moving parts are articulation nodes",
        spec.model.skeleton.id,
      );

    const validated: IAutoMovieValidation = AutoMovieEngineValidation.validateModel({
      model: spec.model,
    });
    if (validated.success === false)
      for (const violation of validated.violations)
        out.items.push({
          ...violation,
          path: violation.path.replace("$input", "$input.model"),
        });

    if (spec.articulation !== null)
      gateArticulation(spec.articulation, spec.model, out);

    if (out.items.length > 0) return { success: false, violations: out.items };
    return { success: true, prop: spec };
  }

  /**
   * One member's model-space vertical extent inside a compiled formation, in
   * metres above the slot it stands on.
   *
   * A formation stores where its members stand, not how tall they are: the
   * compiled bounds are the box of slot positions, so their vertical span is
   * the ground's, and a camera solved from it frames a crowd as a flat carpet.
   * The member's own model supplies the missing dimension, found by the runtime
   * id {@link productionRuntimeModelId} gives the formation's model group and
   * measured through {@link computeModelRestExtentY}, the read a node subject is
   * measured with, so a hero promoted out of the unit and its anonymous
   * neighbours are the same height by construction.
   *
   * Falls back to {@link AutoMovieEngineDefaultSubjectHeight} standing on the
   * slot when the group's runtime model is not among `models`, draws nothing,
   * or measures shorter than {@link AutoMovieEngineMinMeasuredSubjectHeight},
   * the same stand-in and threshold a node subject takes.
   */
  export function formationMemberExtent(
    formation: Pick<IAutoMovieCompiledFormation, "model">,
    models: readonly IAutoMovieModel[] | undefined,
  ): IAutoMovieFormationMemberExtent.IResult {
    const id: string = productionRuntimeModelId(formation.model);
    const model: IAutoMovieModel | undefined = (models ?? []).find(
      (candidate: IAutoMovieModel): boolean => candidate.id === id,
    );
    const extent: IFormationMemberExtent | null =
      model === undefined ? null : computeModelRestExtentY(model);
    return extent === null ||
      extent.max - extent.min < AutoMovieEngineMinMeasuredSubjectHeight
      ? { min: 0, max: AutoMovieEngineDefaultSubjectHeight }
      : extent;
  }

  /**
   * The world-space box, in metres, that one formation's members occupy at a
   * shot-local instant.
   *
   * The unit's designed bounds go through {@link transformFormationBounds} under
   * the cue sampled formation motion reports at that instant, so a mass that
   * has marched, wheeled, or closed its ranks is framed where it is. Both reads
   * are the builder's own: the ground gate that refuses a member standing off
   * its staged surface asks the same two functions the same way, so a gate and
   * a camera cannot disagree about where a unit is. A time before 0 reads the
   * unit as it stands at 0.
   *
   * The transformed slot box is then widened on X and Z by the member radius
   * the compiler derived for LOD projection, ignored when negative, and its Y
   * range raised by the member's own extent, because the box of slot positions
   * is a footprint: the outermost member's body hangs over its edge and its
   * head stands above it.
   */
  export function formationSubjectBox(
    props: IAutoMovieFormationSubjectBox.IProps,
  ): IAutoMovieSubjectBox {
    const moved: IAutoMovieFormationBounds = AutoMovieEnginePopulationFormation.transformFormationBounds(
      props.formation.bounds,
      props.formation.anchor,
      AutoMovieEnginePopulationFormation.sampleFormationMotion(
        props.motions,
        props.formation.id,
        Math.max(0, props.seconds),
      ),
      props.formation.facingDeg,
    );
    const pad: number = Math.max(0, props.formation.projectionRadius);
    return {
      min: {
        x: moved.min.x - pad,
        y: moved.min.y + props.member.min,
        z: moved.min.z - pad,
      },
      max: {
        x: moved.max.x + pad,
        y: moved.max.y + props.member.max,
        z: moved.max.z + pad,
      },
    };
  }

  /**
   * Restate a world box as the base, height and radius the framing grammar
   * solves from.
   *
   * `radius` is half the horizontal diagonal rather than half the wider side. A
   * camera approaches on its staged bearing and an `orbit` sweeps that bearing
   * 45 degrees, so the horizontal span the frame must hold varies with the
   * bearing, and its widest value over every bearing is exactly the box's
   * diagonal. The diagonal bounds horizontal orthogonal projection at every
   * bearing. It does not alone prove full perspective enclosure through a
   * camera move; camera compilation and contract grading own their sampled view
   * decisions.
   *
   * `base` is the box's bottom centre, not the members' centroid: a mass that
   * is denser on one flank has a centroid off its own middle. All three values
   * are in metres, and the box must be ordered (`max >= min` on every axis). If
   * the ordinary half-diagonal overflows before halving, halved coordinates
   * recover a representable radius; ordinary finite results keep their
   * arithmetic order. Height and a genuinely unrepresentable radius can still
   * overflow, and callers own admission of those derived values.
   *
   * @param box World box of the subject, in metres.
   * @returns A new framed box sharing no object with `box`.
   */
  export function framedBoxOf(box: IAutoMovieSubjectBox): IAutoMovieFramedBox {
    // A coordinate difference can overflow only past half the largest double;
    // the halves are then subtracted instead.
    const extent: number = Math.max(
      Math.abs(box.min.x),
      Math.abs(box.max.x),
      Math.abs(box.min.z),
      Math.abs(box.max.z),
    );
    const halfDiagonal: number =
      extent > Number.MAX_VALUE / 2
        ? Math.hypot(box.max.x / 2 - box.min.x / 2, box.max.z / 2 - box.min.z / 2)
        : Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    return {
      base: {
        x: midpoint(box.min.x, box.max.x),
        y: box.min.y,
        z: midpoint(box.min.z, box.max.z),
      },
      height: box.max.y - box.min.y,
      radius: halfDiagonal,
    };
  }

  /**
   * Seconds into a clip's stride cycle at `localTime`, or `null` when the clip
   * states no cycle to resume.
   *
   * A carried `gaitCycle` is authoritative: it is how a non-looping composite,
   * such as the film ladder's arranged performance, still knows its stride
   * phase, and the answer is `(phaseAt + localTime) mod period`. A cycle with a
   * non-positive period, or a non-finite `phaseAt`, answers `null` rather than
   * a `NaN` phase. Without a cycle, a looping clip answers `localTime mod
   * duration`, the wrap the motion sampler applies, and a one-shot clip or a
   * looping clip of non-positive duration answers `null`. The phase is in `[0,
   * period)` seconds. `resolveBeatEnd` and `resolveBeatOpening` store it as an
   * actor's `gaitPhase`, which the next beat resumes mid-stride from.
   *
   * @param clip The validated clip the actor plays.
   * @param localTime Clip-local seconds at the instant being resumed from.
   * @returns The phase in seconds, or `null` when there is no cycle.
   */
  export function gaitPhaseOf(
    clip: IAutoMovieMotion,
    localTime: number,
  ): number | null {
    const cycle: IAutoMovieGaitCycle | null = clip.gaitCycle ?? null;
    if (cycle !== null) {
      if (cycle.period <= 0) return null;
      return addPositiveModulo(cycle.phaseAt, localTime, cycle.period);
    }
    if (!clip.loop || clip.duration <= 0) return null;
    return positiveModulo(localTime, clip.duration);
  }

  /**
   * Gate the object clips a shot's source authored, so a moving thing that is
   * not a performer can reach a compiled shot.
   *
   * {@link builtOpeningPanelPlacements} promises that a door which swings on
   * screen is an `objectMotions` clip over the panel node ids it answers with,
   * and {@link IAutoMoviePropArticulation} promises that a prop's hinge is a
   * lowered joint a clip drives. Both are one thing, a node in the staged graph
   * turned over the shot's own clock: a building's panel is a staged set piece
   * (`<environment>/<element>`) and a prop's leaf is a lowered articulation
   * joint (`<placement>/<joint>`), so one channel serves both.
   *
   * Every clip first passes the transform-clip artifact rule with a channel
   * gate that refuses, each with its own path and reason:
   *
   * - A node no shot staged, or a joint no staged prop declares, because a clip
   *   addressing nothing would be stored and rendered as silence;
   * - A node a performance already drives, because a transform clip written over
   *   a rig would fight the pose every frame;
   * - A channel a baked clip already drives, and an id a baked clip or an earlier
   *   authored clip already carries, because each channel and each clip id has
   *   one authority;
   * - A key outside `[0, duration]`, which no frame reads;
   * - `cubicspline` interpolation, because a spline's tangents can overshoot a
   *   travel bound between two keys that both satisfy it, and nothing
   *   downstream clamps an object clip.
   *
   * A scene whose lowered graph carries one id twice is refused at the gate's
   * path, since no frame can be resolved for it. Only a prop `forgeProp`
   * accepts contributes joints; its own refusals belong to `forgeProp` and the
   * placement gate. When all of that passes and a staged prop binds an
   * articulation profile, the clips resolve through {@link resolveFrame} at time
   * `0`, at every authored key, at analytical quaternion-component extrema and
   * just inside key boundaries. Periodic direct curves share their first-cycle
   * bound. Profiles bind at their placement prefix, and a channel the clips
   * drive past its declared travel is reported once, naming the profile. A
   * channel a clip does not drive is never blamed, even if its rest pose
   * breaches. An empty clip list answers no violations. The critical clock
   * bounds directly interpolated components; it does not derive additional
   * extrema for nonlinear channel-space driver combinations.
   *
   * @param gate The clips, the staged scene and what the shot already drives.
   * @returns The violations, empty when every clip is admitted.
   */
  export function gateAuthoredObjectMotions(
    gate: IAutoMovieObjectMotionGate,
  ): IAutoMovieConstraintViolation[] {
    const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    if (gate.clips.length === 0) return out.items;

    const registry: Record<string, IAutoMoviePropSpec> = Object.create(null);
    for (const spec of gate.props ?? [])
      if (registry[spec.node] === undefined && forgeProp(spec).success)
        registry[spec.node] = spec;

    const placements: Set<string> = new Set(
      gate.scene.nodes.map((node: IAutoMovieSceneNode): string => node.id),
    );
    const staged: Set<string> = new Set([
      ...placements,
      ...gate.scene.cameras.map((camera: IAutoMovieCamera): string => camera.id),
      ...gate.scene.lights.map((light: IAutoMovieLight): string => light.id),
    ]);
    const lowered: IAutoMovieNode[] = AutoMovieEngineResolve.sceneToNodes({
      scene: gate.scene,
      props: registry,
      allowPartialModels: true,
    });

    const seen: Set<string> = new Set();
    const collided: string[] = [];
    for (const node of lowered) {
      if (seen.has(node.id)) collided.push(node.id);
      seen.add(node.id);
    }
    if (collided.length !== 0)
      out.push(
        "type",
        gate.path,
        `the lowered scene carries ${collided[0]!} twice, so no object clip over this shot can be resolved; rename the colliding scene node or prop joint`,
        collided,
      );

    const drivable: Set<string> = new Set(
      lowered
        .map((node: IAutoMovieNode): string => node.id)
        .filter((id: string): boolean => !staged.has(id)),
    );
    for (const id of placements) if (!gate.performed.has(id)) drivable.add(id);
    // Keyed by channel rather than by node, the grain the sampler resolves at: a
    // baked flight owning a projectile's translation leaves its rotation free.
    const bakedChannels: Set<string> = new Set(
      gate.baked.flatMap((clip: IAutoMovieClip): string[] =>
        clip.tracks.map((track: IAutoMovieTrack): string =>
          AutoMovieEngineResolve.channelKey(track.channel),
        ),
      ),
    );
    const bakedIds: Set<string> = new Set(
      gate.baked.map((clip: IAutoMovieClip): string => clip.id),
    );

    const channelGate: IAutoMovieClipChannelGate = (
      channel: IAutoMovieChannel,
      channelPath: string,
      violations: IAutoMovieConstraintViolation[],
    ): void => {
      AutoMovieEngineValidation.validateHonorableChannel(channel, channelPath, violations);
      if (channel.kind !== "node") return;
      const node: string = channel.node;
      if (!drivable.has(node)) {
        pushViolation(
          violations,
          "type",
          `${channelPath}.node`,
          gate.performed.has(node)
            ? `object motion node "${node}" is driven by this shot's performance; a performer moves off its rig, not off a transform clip`
            : `object motion node "${node}" is neither a staged scene node nor a lowered prop articulation joint of this shot`,
          node,
        );
        return;
      }
      const key: string = AutoMovieEngineResolve.channelKey(channel);
      if (bakedChannels.has(key))
        pushViolation(
          violations,
          "type",
          channelPath,
          `object motion channel "${key}" is already driven by a clip this shot baked; one channel carries one authority`,
          key,
        );
    };

    const ids: Map<string, number> = new Map();
    const times: Set<number> = new Set([0]);
    gate.clips.forEach((clip: IAutoMovieClip, index: number): void => {
      const path: string = `${gate.path}[${index}]`;
      AutoMovieEngineValidation.validateClipArtifact(clip, path, out.items, channelGate);
      const first: number | undefined = ids.get(clip.id);
      if (first !== undefined)
        out.push(
          "type",
          `${path}.id`,
          `object motion clip id "${clip.id}" duplicates ${gate.path}[${first}].id`,
          clip.id,
        );
      else if (bakedIds.has(clip.id))
        out.push(
          "type",
          `${path}.id`,
          `object motion clip id "${clip.id}" collides with a clip this shot baked`,
          clip.id,
        );
      else ids.set(clip.id, index);

      clip.tracks.forEach((track: IAutoMovieTrack, trackIndex: number): void => {
        const trackPath: string = `${path}.tracks[${trackIndex}]`;
        if (track.interpolation === "cubicspline")
          out.push(
            "type",
            `${trackPath}.interpolation`,
            "an object motion track interpolates step or linear; a spline's tangents can leave a declared travel between two keys, and nothing clamps an object clip downstream",
            track.interpolation,
          );
        track.times.forEach((time: number, timeIndex: number): void => {
          if (time >= 0 && time <= gate.duration) {
            times.add(time);
            return;
          }
          out.push(
            "range",
            `${trackPath}.times[${timeIndex}]`,
            `object motion key must land inside the shot's own clock of 0..${gate.duration}s`,
            time,
          );
        });
      });
    });
    if (out.items.length > 0) return out.items;

    const profiles: IAutoMovieProfileApplication[] = gate.scene.nodes.flatMap(
      (placement: IAutoMovieSceneNode): IAutoMovieProfileApplication[] => {
        const spec: IAutoMoviePropSpec | undefined = registry[placement.model];
        if (spec === undefined || spec.articulation === null) return [];
        return [
          {
            profile: spec.articulation.profile,
            binding: spec.articulation.binding,
            nodePrefix: AutoMovieEngineResolve.placementNodePrefix(placement.id),
          },
        ];
      },
    );
    if (profiles.length === 0) return out.items;
    for (const time of authoredRotationCriticalTimes(gate.clips, gate.duration))
      times.add(time);
    // Only the channels these clips drive: `resolveFrame` clamps every bound
    // profile, so a prop whose rest joint already sits outside its own travel
    // would breach here too, and that is its own gate's fault to report.
    const driven: Set<string> = new Set(
      gate.clips.flatMap((clip: IAutoMovieClip): string[] =>
        clip.tracks.map((track: IAutoMovieTrack): string =>
          AutoMovieEngineResolve.channelKey(track.channel),
        ),
      ),
    );
    const reported: Set<string> = new Set();
    for (const seconds of [...times].sort(
      (left: number, right: number): number => left - right,
    )) {
      const violations: IAutoMovieResolveViolation[] = AutoMovieEngineResolve.resolveFrame({
        nodes: lowered,
        clip: gate.clips,
        limits: [],
        profiles,
        seconds,
      }).violations;
      for (const violation of violations) {
        // One channel, one refusal: a hinge held past its travel breaches at
        // every sampled key, and the author corrects one number.
        if (!driven.has(violation.channel) || reported.has(violation.channel))
          continue;
        reported.add(violation.channel);
        out.push(
          "range",
          gate.path,
          `object motion drives "${violation.channel}" past the travel profile "${violation.profile}" declares for it`,
          violation.channel,
        );
      }
    }
    return out.items;
  }

  /**
   * Gate every action of a beat's performance against the staged world and sort
   * the list into the plan the later stages of `performShot` read.
   *
   * Each action, at `<base>[i]`, is checked for:
   *
   * - Its actor: an id or a non-empty list of distinct ids, each a staged node or
   *   camera, and a camera only for a `frame` action;
   * - Its timing: a start inside `[0, duration]`, a positive duration or
   *   `"auto"`, a span inside the shot, an `"auto"` span that is not empty
   *   because it starts at the shot's end, and a positive integer `repeat`.
   *
   * A `frame` action must also state a usable framing and move, name exactly
   * one staged camera, and frame a subject that resolves. Only a follow move
   * admits nonnegative aim lookahead seconds. Ordinary focus and focal length
   * are gated as lens intents. Timed focus pulls resolve after object motion is
   * available. The first camera a `frame` action names becomes the live camera,
   * and a second camera is refused, because a take has one live camera. Every
   * other action joins the stage list and is gated by
   * {@link gatePerformShotStageAction}. Violations go into the context's
   * collector; the plan can still contain actions with violations. performShot
   * consumes it only after the collector is clean.
   *
   * @param context The shot's staged tables and collector.
   * @param actions The performing action list, the revise pass's when present.
   * @returns The plan: live camera, stage list and its paths, and the jobs.
   */
  export function gatePerformShotActions(
    context: IAutoMovieEnginePerformShotGateContext,
    actions: readonly IAutoMovieActionCall[],
  ): IAutoMovieEnginePerformShotActionPlan {
    const plan: IAutoMovieEnginePerformShotActionPlan = {
      liveCamera: null,
      stageActions: [],
      stageActionPaths: [],
      frames: [],
      launches: [],
      attachments: [],
    };
    actions.forEach((action: IAutoMovieActionCall, index: number): void => {
      const path: string = `${context.base}[${index}]`;
      const actors: string[] = performShotActors(action);
      gateActors(context, action, actors, path);
      gateTiming(context, action, path);
      if (action.verb !== "frame") {
        plan.stageActions.push(action);
        plan.stageActionPaths.push(`${path}.region`);
        gatePerformShotStageAction(context, plan, action, actors, index);
        return;
      }
      validatePerformShotFraming(context.out, path, action.framing, action.move);
      if (action.lookahead !== undefined) {
        if (action.move !== "follow")
          context.out.push(
            "type",
            `${path}.lookahead`,
            'camera aim lookahead requires a "follow" move',
            action.lookahead,
          );
        else if (action.lookahead < 0)
          context.out.push(
            "range",
            `${path}.lookahead`,
            `camera aim lookahead must be nonnegative seconds, but was ${describeInvalidValue(action.lookahead)}`,
            action.lookahead,
          );
      }
      const subject: IAutoMovieVector3 | null = resolvePerformShotTarget(
        context,
        {
          target: action.on,
          path: `${path}.on`,
          label: "frame target",
          subject: "a frame subject",
          seconds: 0,
          formationsFramed: true,
        },
      );
      // A timed pull resolves its lens subjects after motion is compiled.
      if (action.focus !== undefined && action.focusPull === undefined)
        resolvePerformShotTarget(context, {
          target: action.focus,
          path: `${path}.focus`,
          label: "focus target",
          subject: "a focus subject",
          seconds: 0,
          formationsFramed: true,
        });
      if (action.focalLength !== undefined && action.focalLength <= 0)
        context.out.push(
          "range",
          `${path}.focalLength`,
          `a focal length must be > 0 mm, but was ${describeInvalidValue(action.focalLength)}`,
          action.focalLength,
        );
      if (action.fNumber !== undefined && action.fNumber <= 0)
        context.out.push(
          "range",
          `${path}.fNumber`,
          `a lens stop must be an f-number > 0, but was ${describeInvalidValue(action.fNumber)}`,
          action.fNumber,
        );
      if (typeof action.actor !== "string")
        context.out.push(
          "type",
          `${path}.actor`,
          `a frame action must name exactly one staged camera, not an actor list`,
          action.actor,
        );
      else if (!context.cameraIds.has(action.actor))
        context.out.push(
          "type",
          `${path}.actor`,
          `a frame action's actor must be a staged camera, but "${action.actor}" is not`,
          action.actor,
        );
      else if (plan.liveCamera === null) plan.liveCamera = action.actor;
      else if (plan.liveCamera !== action.actor)
        context.out.push(
          "type",
          `${path}.actor`,
          `one live camera per shot, "${plan.liveCamera}" already frames it`,
          action.actor,
        );
      if (subject !== null) plan.frames.push({ action, index });
    });
    return plan;
  }

  /**
   * Refuse a performance that does not realize the beat's blocking.
   *
   * When the pipeline blocked the beat, the performance must play that plan and
   * not another: the same beat id, a duration within `1e-6` s of the blocked
   * one, every timing anchor covered by a stage action of its actor whose span
   * contains the anchor within `1e-9` s, and the blocked camera intent honoured
   * by the first frame move, its framing and its move. Without a frame move,
   * only a `static` intent is honoured, by the locked-off camera. Each failure
   * is one violation at the field that disagrees.
   *
   * @param context The shot's staged tables and collector.
   * @param blocking The beat's validated blocking.
   * @param stageActions The non-`frame` actions, before any injected recoil.
   * @param frames The frame jobs, already sorted by start.
   */
  export function gatePerformShotBlocking(
    context: IAutoMovieEnginePerformShotGateContext,
    blocking: IAutoMovieBlocking,
    stageActions: readonly IAutoMovieActionCall[],
    frames: readonly IAutoMoviePerformShotFrameJob[],
  ): void {
    const out: IAutoMovieViolationAppendSink = context.out;
    const performance: IAutoMoviePerformance = context.performance;
    const base: string = context.base;
    if (blocking.beat !== performance.beat)
      out.push(
        "type",
        "$input.beat",
        `the performance realizes beat "${performance.beat}" but the blocking plans "${blocking.beat}"`,
        performance.beat,
      );
    if (Math.abs(blocking.duration - performance.duration) > 1e-6)
      out.push(
        "range",
        "$input.duration",
        `the blocking fixed this beat at ${blocking.duration}s, but the performance runs ${performance.duration}s`,
        performance.duration,
      );
    for (const intent of blocking.actors)
      for (const anchor of intent.anchors ?? []) {
        const covered: boolean = stageActions.some(
          (action: IAutoMovieActionCall): boolean => {
            if (!performShotActors(action).includes(intent.node)) return false;
            const [from, to]: [number, number] = performShotActionSpan(
              action,
              performance.duration,
            );
            return anchor.t >= from - 1e-9 && anchor.t <= to + 1e-9;
          },
        );
        if (!covered)
          out.push(
            "range",
            base,
            `anchor "${anchor.cue}" pins ${intent.node} at t=${anchor.t}s, but no action of that actor covers the instant`,
            anchor.t,
          );
      }
    const lead: IAutoMoviePerformShotFrameJob | undefined = frames[0];
    if (lead === undefined) {
      if (blocking.camera.move !== "static")
        out.push(
          "type",
          base,
          `the blocking asks for a "${blocking.camera.move}" camera, but no frame action authors it`,
          blocking.camera.move,
        );
      return;
    }
    if (lead.action.framing !== blocking.camera.framing)
      out.push(
        "type",
        `${base}[${lead.index}].framing`,
        `the blocking frames this beat "${blocking.camera.framing}", but the performance frames "${lead.action.framing}"`,
        lead.action.framing,
      );
    if (lead.action.move !== blocking.camera.move)
      out.push(
        "type",
        `${base}[${lead.index}].move`,
        `the blocking moves the camera "${blocking.camera.move}", but the performance moves "${lead.action.move}"`,
        lead.action.move,
      );
  }

  /**
   * Settle the shot's cameras once the live one is elected: fall back to a
   * camera when no `frame` action elected one, gate the blocking's coverage
   * angles, and gate every camera a move is compiled from.
   *
   * 1. Without an elected camera, the scene's first camera is live and locked off;
   *    a scene with no camera cannot be framed.
   * 2. Each coverage intent must name a staged camera that is neither the live
   *    camera nor one an earlier intent named, state a usable framing and move,
   *    and favour a subject that resolves; a coverage camera never becomes a
   *    second live camera.
   * 3. The live camera, when a `frame` action moves it, and every coverage camera
   *    must have a vertical field of view in `(0, 180)` degrees and a finite
   *    position, because the framing solve divides by `tan(fovY / 2)`; a camera
   *    whose move is a `whip` must also carry a finite rotation, since a whip
   *    pans from it. An unused degenerate camera fails nothing.
   *
   * @param context The shot's staged tables and collector.
   * @param props.liveCamera The camera the frame actions elected, or null.
   * @param props.frames The frame jobs of the live camera.
   * @param props.coverage The blocking's coverage intents, or none.
   * @returns The live camera id, null only when the scene has no camera, and
   *   the coverage jobs that passed.
   */
  export function gatePerformShotCamera(
    context: IAutoMovieEnginePerformShotGateContext,
    props: IAutoMovieGatePerformShotCamera.IProps,
  ): IAutoMovieGatePerformShotCamera.IResult {
    const frames: readonly IAutoMoviePerformShotFrameJob[] = props.frames;
    let liveCamera: string | null = props.liveCamera;
    if (liveCamera === null) {
      const first: IAutoMovieCamera | undefined = context.staged.scene.cameras[0];
      if (first === undefined)
        context.out.push(
          "type",
          "$input",
          "the staged scene has no camera, so the shot cannot be framed",
          context.performance.beat,
        );
      else liveCamera = first.id;
    }
    const coverageJobs: IAutoMoviePerformShotCoverageJob[] = gateCoverage(
      context,
      liveCamera,
      props.coverage,
    );
    const coverageCameras: Map<
      IAutoMovieCamera,
      IAutoMoviePerformShotCoverageJob
    > = new Map(
      coverageJobs.map(
        (
          job: IAutoMoviePerformShotCoverageJob,
        ): [IAutoMovieCamera, IAutoMoviePerformShotCoverageJob] => [
          job.camera,
          job,
        ],
      ),
    );
    context.staged.scene.cameras.forEach(
      (camera: IAutoMovieCamera, index: number): void => {
        const job: IAutoMoviePerformShotCoverageJob | undefined =
          coverageCameras.get(camera);
        const hero: boolean = frames.length > 0 && camera.id === liveCamera;
        if (job === undefined && !hero) return;
        validateFramingCamera(context, camera, `$staged.scene.cameras[${index}]`);
      },
    );
    return { liveCamera, coverageJobs };
  }

  /**
   * Sort the live camera's frame moves by start, in place, and refuse moves
   * that double-book the camera.
   *
   * Two moves starting within `1e-9` s of each other are one `range` violation
   * at the later move's `start`, asking for one framing per instant. An
   * explicit duration that runs, clipped to the shot, more than `1e-9` s past
   * the next move's start is another. An `"auto"` duration yields to the next
   * move by definition, so it never overlaps. The sorted order is the one the
   * blocking gate, the camera compile and `cameraIntent` read.
   *
   * @param context The shot's staged tables and collector.
   * @param frames The frame jobs; sorted in place by `action.start`.
   */
  export function gatePerformShotFrameOverlaps(
    context: IAutoMovieEnginePerformShotGateContext,
    frames: IAutoMoviePerformShotFrameJob[],
  ): void {
    frames.sort(
      (
        a: IAutoMoviePerformShotFrameJob,
        b: IAutoMoviePerformShotFrameJob,
      ): number => a.action.start - b.action.start,
    );
    for (let i: number = 0; i + 1 < frames.length; ++i) {
      const move: IAutoMoviePerformShotFrameJob = frames[i]!;
      const next: IAutoMoviePerformShotFrameJob = frames[i + 1]!;
      const path: string = `${context.base}[${next.index}].start`;
      if (next.action.start <= move.action.start + 1e-9) {
        context.out.push(
          "range",
          path,
          `frame moves share the same start time ${next.action.start}s on the live camera; choose one framing for that instant`,
          next.action.start,
        );
        continue;
      }
      if (move.action.duration === "auto") continue;
      const end: number = Math.min(
        move.action.start + move.action.duration,
        context.performance.duration,
      );
      if (end > next.action.start + 1e-9)
        context.out.push(
          "range",
          path,
          `frame moves overlap, the previous move runs until ${end}s, but this one starts at ${next.action.start}s`,
          next.action.start,
        );
    }
  }

  /**
   * Refuse two overlapping actions of one actor whose clips, after their region
   * masks, author the same channel.
   *
   * Region names are only mask policy: a `fullBody` gait that authors legs and
   * arms shares nothing with a head-only `lookAt`, but does collide with an arm
   * gesture. So each overlapping pair is compared by the content its
   * synthesized clip actually carries: the bones its region keeps, the root
   * when the actor has a single region or the action is `lowerBody` or
   * `fullBody`, and the expression for a `face` action. Two actions overlap
   * when one starts more than `1e-9` s before the other ends. A shared channel
   * is one `range` violation at the later action's `start`, listing `root`, the
   * shared bones in code-unit order, and `expression`.
   *
   * Synthesis only follows a clean input gate, so the check is skipped for
   * every actor once the collector holds a violation: a malformed request must
   * return its located violations rather than reach a throwing synthesizer.
   *
   * @param context The shot's staged tables and collector.
   * @param actions The performing action list; `frame` actions are ignored.
   * @param synthesize The shot's memoized synthesizer, shared with the compile.
   */
  export function gatePerformShotRegionOverlaps(
    context: IAutoMovieEnginePerformShotGateContext,
    actions: readonly IAutoMovieActionCall[],
    synthesize: IAutoMovieActionSynthesizer,
  ): void {
    const duration: number = context.performance.duration;
    const byActor: Map<string, IGatePerformShotRegionOverlapsByActorEntryItem[]> =
      new Map();
    actions.forEach((action: IAutoMovieActionCall, index: number): void => {
      if (action.verb === "frame") return;
      for (const actor of performShotActors(action)) {
        const list: IGatePerformShotRegionOverlapsListItem[] =
          byActor.get(actor) ?? [];
        list.push({ action, index });
        byActor.set(actor, list);
      }
    });
    for (const [actor, list] of byActor) {
      if (context.out.items.length > 0) continue;
      const layered: boolean =
        new Set(
          list.map(
            (entry: { action: IAutoMovieActionCall }): AutoMovieBodyRegion =>
              AutoMovieEngineKinematics.actionRegion(entry.action),
          ),
        ).size > 1;
      const carried: Map<IAutoMovieActionCall, ICarriedContent> = new Map();
      function contentOf(action: IAutoMovieActionCall): ICarriedContent {
        const cached: ICarriedContent | undefined = carried.get(action);
        if (cached !== undefined) return cached;
        const content: ICarriedContent = carriedContent(
          synthesize(action, actor),
          AutoMovieEngineKinematics.actionRegion(action),
          layered,
        );
        carried.set(action, content);
        return content;
      }
      const sorted: IGatePerformShotRegionOverlapsSortedItem[] = [...list].sort(
        (
          a: { action: IAutoMovieActionCall },
          b: { action: IAutoMovieActionCall },
        ): number =>
          performShotActionSpan(a.action, duration)[0] -
          performShotActionSpan(b.action, duration)[0],
      );
      for (let i: number = 0; i + 1 < sorted.length; ++i) {
        const a: { action: IAutoMovieActionCall; index: number } = sorted[i]!;
        const [a0, a1]: [number, number] = performShotActionSpan(
          a.action,
          duration,
        );
        for (let j: number = i + 1; j < sorted.length; ++j) {
          const b: { action: IAutoMovieActionCall; index: number } = sorted[j]!;
          const [b0, b1]: [number, number] = performShotActionSpan(
            b.action,
            duration,
          );
          if (b0 >= a1 - 1e-9) break;
          const aContent: ICarriedContent = contentOf(a.action);
          const bContent: ICarriedContent = contentOf(b.action);
          const shared: string[] = [
            ...(aContent.root && bContent.root ? ["root"] : []),
            ...[...aContent.bones]
              .filter((bone: AutoMovieHumanoidBone): boolean =>
                bContent.bones.has(bone),
              )
              .sort(AutoMovieEngineText.compareCodeUnits),
            ...(aContent.expression && bContent.expression ? ["expression"] : []),
          ];
          if (shared.length > 0 && b1 > a0 + 1e-9)
            context.out.push(
              "range",
              `${context.base}[${b.index}].start`,
              `${actor} has overlapping ${AutoMovieEngineKinematics.actionRegion(a.action)} and ${AutoMovieEngineKinematics.actionRegion(b.action)} actions that both author ${shared.join(", ")} after region masking; move one action, shorten it, or author disjoint content`,
              b.action.start,
            );
        }
      }
    }
  }

  /**
   * Gate the verb-specific fields of one non-`frame` action, and record the
   * `launch` and `attachTo` jobs that pass.
   *
   * Per verb, at `<base>[i]`:
   *
   * - `locomote`: a gait the actor's own context lists, when gaits were supplied,
   *   and a non-relative destination that resolves at the action's start and
   *   leaves each staged actor horizontal travel, since a vertical-only move is
   *   not a walk.
   * - `launch`: a positive speed, an `onHit` force in `[0, 1]`, a staged
   *   projectile that is not one of the launching actors, an aim that resolves
   *   and is not the projectile itself; `onHit` needs a node or bone aim naming
   *   a staged scene node, because a point or group identifies no struck actor
   *   and a camera cannot perform the injected recoil.
   * - `enact`: a nonblank authored clip id for the host to resolve.
   * - `react`: a force in `[0, 1]` and a blow source that resolves, because the
   *   reference synthesizer otherwise snaps the body back as if struck from the
   *   front.
   * - `emote`: an intensity in `[0, 1]`.
   * - `lookAt` and `reach`: a target that resolves; `reach` also needs a rig
   *   whose elbow can bend the named arm.
   * - `point` and `strike` gestures: a right arm that can bend, because the
   *   reference synthesizer solves that arm, and an aim that resolves.
   * - `attachTo`: a child distinct from its rigged parent, a bone on that rig
   *   and, when supplied, an offset with a finite position and a unit
   *   rotation.
   * - `hold`: nothing beyond the shared checks.
   *
   * An unbendable arm is refused here because the synthesizer answers such a
   * verb with `null` and the builder skips a `null` clip, so the shot would
   * otherwise succeed having performed nothing.
   *
   * @param context The shot's staged tables and collector.
   * @param plan The plan being built; passing launches and attachments join it.
   * @param action The non-`frame` action.
   * @param actors The actor ids the action names.
   * @param index Position of the action in the performing action list.
   */
  export function gatePerformShotStageAction(
    context: IAutoMovieEnginePerformShotGateContext,
    plan: IAutoMovieEnginePerformShotActionPlan,
    action: Exclude<IAutoMovieActionCall, IAutoMovieCameraAction>,
    actors: readonly string[],
    index: number,
  ): void {
    const path: string = `${context.base}[${index}]`;
    const out: IAutoMovieViolationAppendShotGateSink = context.out;
    switch (action.verb) {
      case "locomote": {
        if (context.gaits !== undefined)
          for (const actor of actors) {
            const available: readonly string[] | undefined = context.gaits(actor);
            if (available !== undefined && !available.includes(action.gait))
              out.push(
                "type",
                `${path}.gait`,
                `locomote gait "${describeInvalidValue(action.gait)}" is not one of actor "${describeInvalidValue(actor)}"'s gaits (${
                  available.length === 0 ? "none supplied" : available.join(", ")
                })`,
                action.gait,
              );
          }
        const relative: boolean =
          action.to.kind === "direction" || action.to.kind === "offscreen";
        if (relative) return;
        const destination: IAutoMovieVector3 | null = resolvePerformShotTarget(
          context,
          {
            target: action.to,
            path: `${path}.to`,
            label: "locomote target",
            subject: "a locomote destination",
            seconds: action.start,
            formationsFramed: false,
          },
        );
        if (destination === null) return;
        for (const actor of actors) {
          if (!context.nodeIds.has(actor)) continue;
          const origin: IAutoMovieVector3 = context.nodePositions.get(actor)!;
          const displacement: IAutoMovieClassifyLocomoteGroundDisplacement.IResult =
            classifyLocomoteGroundDisplacement({
              x: destination.x - origin.x,
              y: destination.y - origin.y,
              z: destination.z - origin.z,
            });
          if (displacement.verticalOnly)
            out.push(
              "range",
              `${path}.to`,
              `actor "${describeInvalidValue(actor)}" cannot locomote to a vertical-only destination (${Math.abs(destination.y - origin.y)} m height change with ${displacement.groundDistance} m XZ travel); choose a walkable ground point with horizontal travel or use another action verb`,
              action.to,
            );
        }
        return;
      }
      case "launch": {
        if (action.speed <= 0)
          out.push(
            "range",
            `${path}.speed`,
            `a launch speed must be > 0 m/s, but was ${describeInvalidValue(action.speed)}`,
            action.speed,
          );
        if (
          action.onHit !== undefined &&
          (action.onHit.force < 0 || action.onHit.force > 1)
        )
          out.push(
            "range",
            `${path}.onHit.force`,
            `reaction force must be within [0, 1], but was ${describeInvalidValue(action.onHit.force)}`,
            action.onHit.force,
          );
        const target: IAutoMovieVector3 | null = resolvePerformShotTarget(
          context,
          {
            target: action.at,
            path: `${path}.at`,
            label: "launch target",
            subject: "a launch target",
            seconds: 0,
            formationsFramed: false,
          },
        );
        const aimNode: string | null =
          action.at.kind === "node" || action.at.kind === "bone"
            ? action.at.node
            : null;
        // A recoil needs an identified struck actor, never a guessed group member.
        if (action.onHit !== undefined && aimNode === null)
          out.push(
            "type",
            `${path}.at`,
            "a launch's onHit requires a node or bone target identifying one staged scene node to recoil; a point or group identifies no struck actor; drop onHit or name the struck actor",
            action.at,
          );
        // A camera is a place to aim at, never a performer, but `onHit` injects
        // a recoil naming the struck id past the actor gate above.
        if (
          action.onHit !== undefined &&
          aimNode !== null &&
          context.cameraIds.has(aimNode)
        )
          out.push(
            "type",
            `${path}.at`,
            `a launch's onHit recoils the id it strikes, but "${aimNode}" is a camera, and a camera performs nothing but frame; drop onHit to shoot at the lens, or aim at a staged scene node`,
            action.at,
          );
        const stagedProjectile: boolean = context.nodeIds.has(action.projectile);
        if (!stagedProjectile)
          out.push(
            "type",
            `${path}.projectile`,
            `a launch's projectile "${describeInvalidValue(action.projectile)}" must be a staged scene node`,
            action.projectile,
          );
        if (actors.includes(action.projectile))
          out.push(
            "type",
            `${path}.projectile`,
            `a launch's projectile "${describeInvalidValue(action.projectile)}" cannot also be a launching actor`,
            action.projectile,
          );
        if (action.at.kind === "node" && action.at.node === action.projectile)
          out.push(
            "type",
            `${path}.at`,
            `a launch's projectile "${describeInvalidValue(action.projectile)}" cannot target itself`,
            action.at,
          );
        if (stagedProjectile && target !== null)
          plan.launches.push({
            action,
            index,
            origin: context.nodePositions.get(action.projectile)!,
            target,
            targetNode: aimNode,
          });
        return;
      }
      case "enact":
        out.nonEmpty(`${path}.clip`, action.clip, "enact clip id");
        return;
      case "react":
        if (action.force < 0 || action.force > 1)
          out.push(
            "range",
            `${path}.force`,
            `reaction force must be within [0, 1], but was ${describeInvalidValue(action.force)}`,
            action.force,
          );
        resolvePerformShotTarget(context, {
          target: action.from,
          path: `${path}.from`,
          label: "react source",
          subject: "a react source",
          seconds: 0,
          formationsFramed: false,
        });
        return;
      case "emote":
        if (action.intensity < 0 || action.intensity > 1)
          out.push(
            "range",
            `${path}.intensity`,
            `emote intensity must be within [0, 1], but was ${describeInvalidValue(action.intensity)}`,
            action.intensity,
          );
        return;
      case "lookAt":
        resolvePerformShotTarget(context, {
          target: action.to,
          path: `${path}.to`,
          label: "lookAt target",
          subject: "a lookAt target",
          seconds: 0,
          formationsFramed: false,
        });
        return;
      case "reach":
        resolvePerformShotTarget(context, {
          target: action.to,
          path: `${path}.to`,
          label: "reach target",
          subject: "a reach target",
          seconds: 0,
          formationsFramed: false,
        });
        refuseUnbendableArm(context, action.hand, `${path}.hand`, actors);
        return;
      case "gesture":
        if (action.kind !== "point" && action.kind !== "strike") return;
        refuseUnbendableArm(context, "right", `${path}.kind`, actors);
        if (action.at !== undefined)
          resolvePerformShotTarget(context, {
            target: action.at,
            path: `${path}.at`,
            label: `${action.kind} gesture target`,
            subject: `a ${action.kind} gesture target`,
            seconds: 0,
            formationsFramed: false,
          });
        else
          out.push(
            "type",
            `${path}.at`,
            `a ${action.kind} gesture target must resolve to a point (${AutoMovieEnginePositionalTargetShape}), but none was given`,
            action.at,
          );
        return;
      case "attachTo": {
        const before: number = out.items.length;
        if (action.offset !== undefined) {
          const at: string = `${path}.offset`;
          const label: string = "attachment offset";
          out.unitQuaternion(
            `${at}.rotation`,
            action.offset.rotation,
            `${label} rotation`,
          );
        }
        for (const child of actors)
          if (child === action.parent)
            out.push(
              "type",
              `${path}.actor`,
              `an attachTo child "${describeInvalidValue(child)}" cannot attach to itself`,
              child,
            );
        if (!context.nodeIds.has(action.parent)) {
          out.push(
            "type",
            `${path}.parent`,
            `an attachTo parent "${describeInvalidValue(action.parent)}" must be a staged scene node`,
            action.parent,
          );
          return;
        }
        const rig: IAutoMovieSkeleton | null = context.skeleton(action.parent);
        if (rig === null)
          out.push(
            "type",
            `${path}.parent`,
            `an attachTo parent "${describeInvalidValue(action.parent)}" must have a rig to attach a bone of`,
            action.parent,
          );
        else if (
          !rig.bones.some(
            (bone: IAutoMovieSkeleton["bones"][number]): boolean =>
              bone.bone === action.bone,
          )
        )
          out.push(
            "type",
            `${path}.bone`,
            `bone "${describeInvalidValue(action.bone)}" is not on ${describeInvalidValue(action.parent)}'s skeleton`,
            action.bone,
          );
        else if (out.items.length === before)
          plan.attachments.push({ action, index });
        return;
      }
      case "hold":
        return;
    }
  }

  /**
   * File film-grammar findings as visual review notes on one beat.
   *
   * Each diagnostic becomes one `visual`-tier note, in input order, whose
   * `issue` reads `<code>: <fact>; <impact>` and whose `suggestion` is the
   * diagnostic's `recovery`. The note shape has no severity or shot field, so
   * `severity`, `shot` and `previousShot` are not carried: the caller passes
   * the findings of one shot or its incoming cut, so `beat` locates the note,
   * and an `"error"` finding files at the same tier as a `"warning"`.
   * `reviewVisualRead` puts these notes ahead of its own framing, contact and
   * silhouette notes.
   *
   * @returns One new note per diagnostic, in the same order.
   */
  export function grammarDiagnosticsToReviewNotes(
    props: IAutoMovieGrammarDiagnosticsToReviewNotes.IProps,
  ): IAutoMovieReviewNote[] {
    return props.diagnostics.map(
      (diagnostic: IAutoMovieGrammarDiagnostic): IAutoMovieReviewNote => ({
        beat: props.beat,
        tier: "visual",
        issue: `${diagnostic.code}: ${diagnostic.fact}; ${diagnostic.impact}`,
        suggestion: diagnostic.recovery,
      }),
    );
  }

  /** A carried child's measured world velocities at the two handoff ends. */
  export interface IHandoffVelocities {
    /** Metres per second as the hand takes the child. */
    grab?: IAutoMovieVector3;

    /** Metres per second as the hand lets the child go. */
    release?: IAutoMovieVector3;
  }

  /**
   * The four scripted-cue events one `attachTo` handoff emits: the child is
   * grabbed and attached at `start`, then detached and released at `end`.
   *
   * Every event names the child as both `actor` and `object` and the parent as
   * `target`, carries no contact point or reaction, and records `actionIndex`,
   * the authored action's index, so a reader can trace it back. Its id is
   * `<kind>:<child>:<parent>:<time>` with the time written by
   * {@link eventTimeKey}. Repeated participant pairs in one formatted time bin
   * collide, and participant ids containing colons can make the delimiter join
   * ambiguous; this constructor does not enforce uniqueness. Times are
   * shot-local seconds. {@link coupleObjects} calls this once per handoff it
   * bakes; a staged mount emits no events at all.
   *
   * @param child Coupled child node id.
   * @param parent Parent node id whose bone carries the child.
   * @param start Shot-local second the child is grabbed and attached.
   * @param end Shot-local second the child is detached and released.
   * @param actionIndex Index of the authored `attachTo` action.
   * @param velocities The child's world velocity at the grab and at the
   *   release, each absent when unmeasured. Defaults to neither.
   * @returns Four new events in grab, attach, detach, release order.
   */
  export function handoffEvents(
    child: string,
    parent: string,
    start: number,
    end: number,
    actionIndex: number,
    velocities: AutoMovieEngineFilm.IHandoffVelocities = {},
  ): IAutoMovieInteractionEvent[] {
    return HANDOFF_KINDS.map(
      ([kind, at]: readonly [
        IAutoMovieInteractionEvent["kind"],
        "start" | "end",
      ]): IAutoMovieInteractionEvent => {
        const time: number = at === "start" ? start : end;
        const velocity: IAutoMovieVector3 | undefined =
          kind === "grab"
            ? velocities.grab
            : kind === "release"
              ? velocities.release
              : undefined;
        return {
          id: `${kind}:${child}:${parent}:${eventTimeKey(time)}`,
          kind,
          source: "scriptedCue",
          time,
          actor: child,
          target: parent,
          object: child,
          point: null,
          actionIndex,
          reaction: null,
          ...(velocity === undefined ? {} : { velocity }),
        };
      },
    );
  }

  /**
   * One shot's lights at one shot-local instant, with the production's sources
   * inherited at the story moment the shot's pin places that instant at.
   *
   * With no production lighting, or for a shot carrying no story pin, the
   * staged lights come back unchanged in a new array, element by element. A
   * film that says nothing about production light therefore renders the frames
   * it always did, and an unpinned shot is never assigned a story moment it did
   * not claim.
   *
   * Otherwise the production is resolved at `storyTime(pin, seconds)` and
   * merged by light id:
   *
   * - A staged light whose id a production source shares is replaced in place by
   *   that source, so the scene says which of the production's lights it stands
   *   under and the production owns the values.
   * - A production source no staged light names is appended after the staged
   *   lights, in declaration order, so a film states its source once instead of
   *   every scene re-declaring it.
   *
   * The current production assembly caller evaluates this helper once at shot
   * time zero. The result is an opening snapshot, not a continuously resampled
   * production-light track; the shot's own lightMotions subsequently animate
   * that snapshot. Returned light objects are staged or resolved objects
   * themselves, not copies.
   */
  export function inheritProductionLighting(
    props: IAutoMovieInheritProductionLighting.IProps,
  ): IAutoMovieLight[] {
    const { lighting, pin }: typeof props = props;
    if (lighting === null || pin === null) return [...props.lights];

    const resolved: IAutoMovieLight[] = resolveProductionLighting({
      lighting,
      storySeconds: autoMovieStoryTime(pin, props.seconds),
    });
    const inherited: Map<string, IAutoMovieLight> = new Map(
      resolved.map((light: IAutoMovieLight): [string, IAutoMovieLight] => [
        light.id,
        light,
      ]),
    );
    const staged: Set<string> = new Set(
      props.lights.map((light: IAutoMovieLight): string => light.id),
    );
    return [
      ...props.lights.map(
        (light: IAutoMovieLight): IAutoMovieLight =>
          inherited.get(light.id) ?? light,
      ),
      ...resolved.filter(
        (light: IAutoMovieLight): boolean => !staged.has(light.id),
      ),
    ];
  }

  /**
   * Appends every film-grammar finding of one cut to `diagnostics`, filed on
   * the incoming shot, in this order: axis crossing, eyeline, jump cut,
   * displacement re-establishing, screen direction, then entrant
   * re-establishing.
   *
   * The axis finding needs both shots to state the same action axis, neither to
   * cross it visibly, and the camera to stand on opposite sides at the two
   * boundaries. The eyeline finding needs the incoming primary subject's gaze
   * to reverse or continue the outgoing one, and reads the wrong screen
   * relation. The jump-cut, displacement and screen-direction findings need
   * both shots to share their primary subject: a same measured size with a
   * camera-bearing change below the angle threshold, a subject displacement
   * beyond the distance threshold into a shot that is not wide, or a reversed
   * horizontal screen motion. The entrant finding names the first subject in id
   * order that the outgoing shot did not observe, when the incoming shot is
   * measured and not wide and no displacement finding was filed.
   *
   * @param diagnostics Finding list of the read, appended to in filing order.
   * @param previous Normalized outgoing shot of the cut.
   * @param incoming Normalized incoming shot of the cut.
   * @param sizeOf Measured size of a shot at a boundary; the read memoizes it.
   * @param thresholds Smallest non-jump bearing change in degrees and largest
   *   displacement in metres that needs no wide shot.
   */
  export function inspectGrammarCut(
    diagnostics: IAutoMovieGrammarDiagnostic[],
    previous: IAutoMovieNormalizedGrammarShot,
    incoming: IAutoMovieNormalizedGrammarShot,
    sizeOf: (
      shot: IAutoMovieNormalizedGrammarShot,
      boundary: "start" | "end",
    ) => AutoMovieCameraFraming | null,
    thresholds: IAutoMovieInspectGrammarCut.IThresholds,
  ): void {
    inspectAxis(diagnostics, previous, incoming);
    inspectEyeline(diagnostics, previous, incoming);
    const incomingSize: AutoMovieCameraFraming | null = sizeOf(
      incoming,
      "start",
    );
    // Each shot is the incoming side of exactly one cut, so a displacement
    // finding filed here is the only re-establishing finding it can carry.
    let reestablished: boolean = false;
    if (
      previous.primarySubject !== null &&
      previous.primarySubject === incoming.primarySubject
    ) {
      const subjectId: string = previous.primarySubject;
      const outgoing: IAutoMovieGrammarSubjectObservation =
        previous.subjectById.get(subjectId)!;
      const arriving: IAutoMovieGrammarSubjectObservation =
        incoming.subjectById.get(subjectId)!;
      const previousSize: AutoMovieCameraFraming | null = sizeOf(
        previous,
        "end",
      );
      const cutAngle: number = cameraBearingAngleDegrees(
        outgoing.end,
        arriving.start,
        previous.camera.end.position,
        incoming.camera.start.position,
      );
      if (
        previousSize !== null &&
        previousSize === incomingSize &&
        cutAngle < thresholds.minimumCutAngleDegrees
      )
        diagnostics.push({
          code: "grammar-jump-cut",
          severity: "warning",
          shot: incoming.id,
          previousShot: previous.id,
          fact: `cut "${previous.id}" -> "${incoming.id}" keeps ${subjectId} at ${incomingSize} size while camera bearing changes ${roundToThousandths(cutAngle)} degrees`,
          impact:
            "the small same-size spatial change can read as an accidental jump",
          recovery: `move camera "${incoming.id}" at least ${thresholds.minimumCutAngleDegrees} degrees around "${subjectId}", change shot size, insert a neutral cutaway, or mark jump-cut`,
        });
      const displacement: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(arriving.start, outgoing.end),
      );
      if (
        displacement > thresholds.reestablishDistance &&
        incomingSize !== null &&
        incomingSize !== "wide"
      ) {
        reestablished = true;
        diagnostics.push({
          code: "grammar-reestablish",
          severity: "warning",
          shot: incoming.id,
          previousShot: previous.id,
          fact: `"${subjectId}" moves ${roundToThousandths(displacement)}m across the cut into a ${incomingSize} shot`,
          impact:
            "the audience loses the subject's new spatial relation without a wide orientation view",
          recovery: `make "${incoming.id}" wide, insert a neutral establishing shot before it, or mark tight-reestablish`,
        });
      }
      inspectScreenDirection(diagnostics, previous, incoming, outgoing, arriving);
    }
    if (reestablished || incomingSize === null || incomingSize === "wide") return;
    const entrant: IAutoMovieGrammarSubjectObservation | undefined =
      incoming.subjects.find(
        (subject: IAutoMovieGrammarSubjectObservation): boolean =>
          previous.subjectById.has(subject.id) === false,
      );
    if (entrant === undefined) return;
    diagnostics.push({
      code: "grammar-reestablish",
      severity: "warning",
      shot: incoming.id,
      previousShot: previous.id,
      fact: `"${entrant.id}" first enters the edit in a ${incomingSize} shot`,
      impact:
        "the audience has no wide spatial introduction for the newly visible subject",
      recovery: `introduce "${entrant.id}" in a wide or neutral establishing shot before "${incoming.id}", or mark tight-reestablish`,
    });
  }

  /**
   * Whether a world-space axis-aligned box intersects a perspective-camera
   * frustum under finite, ordered geometry and a valid lens.
   *
   * Both bodies are convex, and two convex polyhedra meet exactly when an edge
   * of one meets the other: every vertex of the intersection is a vertex of one
   * body lying inside the other, or a crossing of one body's edge with the
   * other's face, and each of those puts some edge of one body inside the
   * other. So the twelve box edges are clipped against the frustum's six
   * half-spaces, and the twelve frustum edges against the box's three slabs.
   * Neither half alone is the answer: a box small enough to sit inside the
   * frame is found only by the first, and a frustum that pierces a mass far
   * wider than itself, a camera standing inside a crowd or above one, only by
   * the second. Touching counts as meeting, and a malformed crop throws the
   * `RangeError` of {@link deliveryCropNdc}.
   *
   * This is what a required subject with a real extent is judged against in
   * `realizeShotContract`. A segment through one point cannot answer for a
   * mass: it reports a crowd absent whenever the frame holds its flank instead
   * of its middle, and present whenever that one point is on screen no matter
   * where the rest of the unit stands.
   *
   * @param props.camera Camera placement, looking down its local −Z.
   * @param props.min Minimum world corner of the box, in metres.
   * @param props.max Maximum world corner of the box, in metres.
   * @param props.near Near clip depth in metres.
   * @param props.far Far clip depth in metres.
   * @param props.halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param props.aspect Frame width over height.
   * @param props.crop Delivery crop, or the whole gate when omitted.
   * @returns True when the box and the frustum share at least one point.
   */
  export function intersectsPerspectiveFrustumBox(
    props: IAutoMovieIntersectsPerspectiveFrustumBox.IProps,
  ): boolean {
    const crop: IAutoMovieDeliveryCropNdc = deliveryCropNdc(props.crop);
    const halfX: number = props.halfY * props.aspect;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      props.camera.rotation,
    );
    const corners: IAutoMovieVector3[] = AutoMovieEngineVector3.boxCorners(
      props.min,
      props.max,
    ).map(
      (corner: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(corner, props.camera.position),
        ),
    );
    for (const [from, to] of BOX_EDGES)
      if (
        localSegmentMeetsPerspectiveFrustum({
          from: corners[from]!,
          to: corners[to]!,
          near: props.near,
          far: props.far,
          halfX,
          halfY: props.halfY,
          crop,
        })
      )
        return true;
    const lens: IAutoMovieVector3[] = frustumCorners(props, halfX, crop);
    for (const [from, to] of BOX_EDGES)
      if (segmentMeetsBox(lens[from]!, lens[to]!, props.min, props.max))
        return true;
    return false;
  }

  /**
   * Whether a world-space segment intersects a perspective-camera frustum.
   *
   * The frustum is the intersection of six half-spaces, so it is convex and the
   * segment is clipped against them one plane at a time in its own parameter.
   * Each plane is linear in camera-local coordinates, which gives algebraic
   * crossings rather than chosen samples. This is why the helper exists: a
   * close shot frames the band between roughly 0.71 and 0.99 of a subject's
   * height, so neither end of the subject is on screen while its middle fills
   * the frame. Testing chosen points, the base, the top or the midpoint,
   * reports such a subject absent; clipping finds it. Touching a face counts as
   * meeting it, and a malformed crop throws the `RangeError` of
   * {@link deliveryCropNdc}.
   *
   * @param props.camera Camera placement, looking down its local −Z.
   * @param props.from Segment start in world metres.
   * @param props.to Segment end in world metres.
   * @param props.near Near clip depth in metres.
   * @param props.far Far clip depth in metres.
   * @param props.halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param props.aspect Frame width over height.
   * @param props.crop Delivery crop, or the whole gate when omitted.
   * @returns True when some point of the segment lies inside or on the frustum.
   */
  export function intersectsPerspectiveFrustumSegment(
    props: IAutoMovieIntersectsPerspectiveFrustumSegment.IProps,
  ): boolean {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      props.camera.rotation,
    );
    function local(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, props.camera.position),
      );
    }
    return localSegmentMeetsPerspectiveFrustum({
      from: local(props.from),
      to: local(props.to),
      near: props.near,
      far: props.far,
      halfX: props.halfY * props.aspect,
      halfY: props.halfY,
      crop: deliveryCropNdc(props.crop),
    });
  }

  /**
   * Whether a world-space sphere may intersect a perspective-camera frustum.
   *
   * The sphere's centre is brought into the camera frame and its signed
   * distance to each of the six planes compared with the radius. Each side
   * plane passes through the lens, and its distance is normalized by the
   * plane's own `hypot(1, tangent)`, so callers must not approximate the radius
   * by padding projected NDC coordinates. Like every plane-by-plane sphere test
   * this is conservative near the frustum's edges and corners: a sphere just
   * outside a corner yet within `radius` of both adjacent planes answers true.
   * Under exact-real arithmetic the geometric approximation errs toward
   * visible: the viewer's formation culling keeps such a member drawn, and
   * `measureAutoMovieGeometry` counts it as visible. A non-finite or negative
   * radius answers false. A malformed crop throws the RangeError of
   * deliveryCropNdc only if radius and depth checks reach the side planes; an
   * earlier false result skips that conversion. Finite centres, valid lens
   * scalars, nearly unit camera rotation and representable intermediate
   * products are premises; boundary rounding is not certified.
   *
   * @param props.camera Camera placement, looking down its local −Z.
   * @param props.center Sphere centre in world metres.
   * @param props.radius Sphere radius in metres.
   * @param props.near Near clip depth in metres.
   * @param props.far Far clip depth in metres.
   * @param props.halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param props.aspect Frame width over height.
   * @param props.crop Delivery crop, or the whole gate when omitted.
   * @returns False only when the sphere is wholly outside some frustum plane.
   */
  export function intersectsPerspectiveFrustumSphere(
    props: IAutoMovieIntersectsPerspectiveFrustumSphere.IProps,
  ): boolean {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(props.camera.rotation),
      AutoMovieEngineVector3.subtract(props.center, props.camera.position),
    );
    const depth: number = -local.z;
    if (
      props.radius < 0 ||
      depth + props.radius < props.near ||
      depth - props.radius > props.far
    )
      return false;
    const halfX: number = props.halfY * props.aspect;
    const crop: IAutoMovieDeliveryCropNdc = deliveryCropNdc(props.crop);
    const rightDistance: number = local.x - depth * halfX * crop.right;
    const leftDistance: number = -local.x + depth * halfX * crop.left;
    const topDistance: number = local.y - depth * props.halfY * crop.top;
    const bottomDistance: number = -local.y + depth * props.halfY * crop.bottom;
    return (
      rightDistance <= props.radius * Math.hypot(1, halfX * crop.right) &&
      leftDistance <= props.radius * Math.hypot(1, halfX * crop.left) &&
      topDistance <= props.radius * Math.hypot(1, props.halfY * crop.top) &&
      bottomDistance <= props.radius * Math.hypot(1, props.halfY * crop.bottom)
    );
  }

  /**
   * Whether a camera-local segment meets a perspective frustum, its faces
   * included.
   *
   * Both ends are already in the camera's frame, looking down −Z with +Y up, so
   * a caller testing many segments of one body transforms each corner once
   * rather than once per segment. The frustum is bounded by the `near` and
   * `far` depths and by the side planes through the lens and the crop's NDC
   * edges at `halfX` and `halfY` tangents. A segment touching a face counts as
   * meeting it.
   *
   * @param props.from Segment start in camera-local metres.
   * @param props.to Segment end in camera-local metres.
   * @param props.near Near clip depth in metres, in front of the lens.
   * @param props.far Far clip depth in metres, beyond `near`.
   * @param props.halfX Horizontal half-field tangent, `tan(fovY / 2) · aspect`.
   * @param props.halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param props.crop The delivery crop in NDC, from {@link deliveryCropNdc}.
   * @returns True when some point of the segment lies inside or on the frustum.
   */
  export function localSegmentMeetsPerspectiveFrustum(
    props: IAutoMovieLocalSegmentMeetsPerspectiveFrustum.IProps,
  ): boolean {
    let lower: number = 0;
    let upper: number = 1;
    for (let plane: number = 0; plane < 6; ++plane) {
      const at0: number = planeValue(props, plane, props.from);
      const at1: number = planeValue(props, plane, props.to);
      const slope: number = at1 - at0;
      // Parallel to the plane: the whole segment is on one side of it, so the
      // sign at either end decides, and there is no crossing to narrow with.
      if (slope === 0) {
        if (at0 > 0) return false;
        continue;
      }
      const crossing: number = -at0 / slope;
      if (slope > 0) upper = Math.min(upper, crossing);
      else lower = Math.max(lower, crossing);
      if (lower > upper) return false;
    }
    return true;
  }

  /**
   * Stamp beat-scoped feedback onto the screenplay graph: every violation
   * produced while working `beatId` gains `node`, the id of the beat node that
   * claims it, so `scriptAncestors` can cascade it up the refinement chain.
   *
   * When the tree is absent or no beat node claims `beatId`, the result is a
   * shallow copy of the input list with no stamp. Otherwise each violation is
   * copied with `node` set, replacing any `node` it already carried. The input
   * list and its violations are never mutated.
   *
   * @param violations Feedback produced while working the beat.
   * @param tree The script's refinement tree, or nothing when it has none.
   * @param beatId Flat script beat id the feedback belongs to.
   * @returns A new list of the same length and order.
   */
  export function locateOnBeat(
    violations: readonly IAutoMovieConstraintViolation[],
    tree: readonly IAutoMovieScriptNode[] | null | undefined,
    beatId: string,
  ): IAutoMovieConstraintViolation[] {
    const node: string | null = beatNodeOf(tree, beatId);
    if (node === null) return [...violations];
    return violations.map(
      (
        violation: IAutoMovieConstraintViolation,
      ): IAutoMovieConstraintViolation => ({ ...violation, node }),
    );
  }

  /**
   * The rotation that points a camera's −Z down `direction` while keeping its
   * horizon level.
   *
   * A shortest-arc rotation from −Z rolls the frame on an off-axis aim; this
   * one builds the standard look-at basis instead, with camera `+Z =
   * −direction`, `x = up × z` and `y = z × x`, so the camera's local X stays
   * horizontal. When the normalized aim's cross product with up has length
   * below `1e-6`, world `+Z` is the reference and the roll is whatever that
   * reference gives. A zero direction states no aim and answers the identity,
   * the camera's rest orientation looking down −Z with a level horizon. Finite
   * direction length does not matter; finite inputs yield a unit quaternion up
   * to rounding, while a non-finite component yields a non-finite result.
   *
   * @param direction World-space direction to look along, any non-zero length.
   * @returns The camera's world rotation.
   */
  export function lookRotation(
    direction: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(direction),
      -1,
    );
    if (z.x === 0 && z.y === 0 && z.z === 0)
      return AutoMovieEngineQuaternion.identity();
    let x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(UP, z);
    if (AutoMovieEngineVector3.length(x) < 1e-6)
      x = AutoMovieEngineVector3.cross(BACK, z);
    x = AutoMovieEngineVector3.normalize(x);
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.cross(z, x);
    // Not `readBasisQuaternion`: this copy has no X-dominant branch. An aim
    // parallel to up reaches trace 0 with X dominant, where the shared kernel
    // would take another Shepperd branch and round differently, changing baked
    // camera rotations.
    const trace: number = x.x + y.y + z.z;
    if (trace > 0) {
      const s: number = Math.sqrt(trace + 1) * 2;
      return AutoMovieEngineQuaternion.normalize({
        w: s / 4,
        x: (y.z - z.y) / s,
        y: (z.x - x.z) / s,
        z: (x.y - y.x) / s,
      });
    }
    if (y.y > z.z) {
      const s: number = Math.sqrt(1 + y.y - x.x - z.z) * 2;
      return AutoMovieEngineQuaternion.normalize({
        w: (z.x - x.z) / s,
        x: (y.x + x.y) / s,
        y: s / 4,
        z: (z.y + y.z) / s,
      });
    }
    const s: number = Math.sqrt(1 + z.z - x.x - y.y) * 2;
    return AutoMovieEngineQuaternion.normalize({
      w: (x.y - y.x) / s,
      x: (z.x + x.z) / s,
      y: (z.y + y.z) / s,
      z: s / 4,
    });
  }

  /**
   * The framing a shot's primary subject measures as at one edited boundary, or
   * null when the shot has no primary subject, the subject's base or top is not
   * in front of the camera, or its derived occupancy is non-finite or
   * negligible.
   *
   * The subject's frame occupancy is the larger of two fractions: its projected
   * height over the frame height, and its horizontal radius over the half-width
   * the frame spans at the subject's depth. `classifyGrammarShotSize` turns
   * that fraction into the nearest framing.
   *
   * @param shot Normalized shot whose primary subject is measured.
   * @param boundary Which edited boundary's camera and subject point to read.
   * @returns The measured framing, or null when it cannot be measured.
   */
  export function measureGrammarShotSize(
    shot: IAutoMovieNormalizedGrammarShot,
    boundary: "start" | "end",
  ): IAutoMovieCameraIntent["framing"] | null {
    if (shot.primarySubject === null) return null;
    const subject: IAutoMovieGrammarSubjectObservation = shot.subjectById.get(
      shot.primarySubject,
    )!;
    const camera: IAutoMovieGrammarCameraObservation = shot.camera[boundary];
    const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);
    const point: IAutoMovieVector3 = subject[boundary];
    const base: IAutoMovieProjectToNdc.IResult = projectToNdc(
      camera,
      point,
      halfY,
      camera.aspect,
    );
    const top: IAutoMovieProjectToNdc.IResult = projectToNdc(
      camera,
      { ...point, y: point.y + subject.height },
      halfY,
      camera.aspect,
    );
    if (base.depth <= AutoMovieEngineGrammarEpsilon || top.depth <= AutoMovieEngineGrammarEpsilon)
      return null;
    const vertical: number = Math.abs(top.ndcY - base.ndcY) / 2;
    const horizontal: number =
      subject.radius / (base.depth * halfY * camera.aspect);
    const occupancy: number = Math.max(vertical, horizontal);
    return occupancy <= AutoMovieEngineGrammarEpsilon
      ? null
      : classifyGrammarShotSize(occupancy);
  }

  /**
   * The world-axis-aligned bound of a supplied model-space subject box.
   *
   * The eight corners of extent go through placeTransformedPoint and their
   * axis-aligned range encloses the transformed input box, assuming finite
   * transform arithmetic. This bounds the portable parts or proxies that the
   * input represents; it does not inspect external asset bytes or renderer-only
   * deformation.
   *
   * `performShot` frames a node subject from this box, `realizeShotContract`
   * and the camera-clearance reports grade the same subject from it, and the
   * production film-grammar pass reads it too, so a camera solved to hold a
   * mass is tested against the mass it was solved for.
   *
   * An extent whose X and Z endpoints are all zero is treated as a point with a
   * height, the shape nodeSubjectExtent returns when nothing could be measured,
   * and goes to pointSubjectBox: only the placement's translation applies by
   * the stand-in boxing policy. This shape test also catches measured vertical
   * segments, so their rotation and scale are ignored here; it does not
   * distinguish them from unmeasured subjects.
   *
   * @param placement The node's world transform.
   * @param extent The model-space box of what the node draws, in metres.
   * @returns A new world box in metres.
   */
  export function nodeSubjectBox(
    placement: IAutoMovieTransform,
    extent: IAutoMovieSubjectBox,
  ): IAutoMovieSubjectBox {
    if (
      extent.min.x === 0 &&
      extent.max.x === 0 &&
      extent.min.z === 0 &&
      extent.max.z === 0
    )
      return pointSubjectBox(placement.translation, {
        min: extent.min.y,
        max: extent.max.y,
      });
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (const x of [extent.min.x, extent.max.x])
      for (const y of [extent.min.y, extent.max.y])
        for (const z of [extent.min.z, extent.max.z]) {
          const corner: IAutoMovieVector3 = placeTransformedPoint(placement, {
            x,
            y,
            z,
          });
          if (corner.x < min.x) min.x = corner.x;
          if (corner.y < min.y) min.y = corner.y;
          if (corner.z < min.z) min.z = corner.z;
          if (corner.x > max.x) max.x = corner.x;
          if (corner.y > max.y) max.y = corner.y;
          if (corner.z > max.z) max.z = corner.z;
        }
    return { min, max };
  }

  /**
   * The model-space box a node subject is framed and graded from: its supplied
   * portable rest extent when measured, otherwise the horizontally degenerate
   * segment of its rig span or stand-in height. External asset bytes and
   * renderer-only deformation are not measured by this rule.
   *
   * `extent` is the drawn box `computeModelRestExtent` measured, or null when
   * the model measured nothing; `rigHeight` is the joint span standing in for
   * it, or null when there is no rig either. Without an extent the result is a
   * segment on the node's own vertical axis from `y = 0`, exactly zero wide,
   * which `nodeSubjectBox` recognizes as unmeasured.
   *
   * A height below {@link AutoMovieEngineMinMeasuredSubjectHeight} is replaced
   * by {@link AutoMovieEngineDefaultSubjectHeight}. A measured model keeps its
   * own floor and its own width even then: a plaza slab 60 m across and 20 mm
   * thick is a real horizontal extent even where its vertical one is unusable.
   * The result is stated once because `performShot` measures a node for the
   * framing solve and `realizeShotContract` measures it again for the grade.
   *
   * @param extent Measured model-space box in metres, or null.
   * @param rigHeight Rig joint span in metres, or null.
   * @returns The model-space box to frame and grade, in metres.
   */
  export function nodeSubjectExtent(
    extent: IAutoMovieSubjectBox | null,
    rigHeight: number | null,
  ): IAutoMovieSubjectBox {
    const measured: number =
      extent === null ? (rigHeight ?? 0) : extent.max.y - extent.min.y;
    const height: number =
      measured >= AutoMovieEngineMinMeasuredSubjectHeight ? measured : AutoMovieEngineDefaultSubjectHeight;
    if (extent === null)
      return {
        min: { x: 0, y: 0, z: 0 },
        max: { x: 0, y: height, z: 0 },
      };
    return {
      min: extent.min,
      max: { x: extent.max.x, y: extent.min.y + height, z: extent.max.z },
    };
  }

  /**
   * Validates one shot observation and returns it in the canonical form the
   * film-grammar read inspects.
   *
   * Throws an `Error` naming the offending field at the first defect, in this
   * order: a duration that is not positive; at each camera boundary, a field of
   * view outside `(0, 180)`, an aspect that is not positive, or a missing
   * position or rotation component; then per subject in id order, a repeated
   * id, a missing point component, a height that is not positive, a radius that
   * is negative or not finite, or a non-finite eyeline point; a primary subject
   * that is not observed; an action axis that repeats or misses an observed
   * subject; and repeated style intents.
   *
   * @param input One observed shot as the production grammar pass built it.
   * @returns A new record whose subjects are sorted and indexed by id and whose
   *   axis endpoints are sorted; the camera and subject objects are shared with
   *   `input`, not copied.
   */
  export function normalizeGrammarShot(
    input: IAutoMovieGrammarShotObservation,
  ): IAutoMovieNormalizedGrammarShot {
    assertGrammarPositive(input.duration, `${input.id}.duration`);
    for (const boundary of ["start", "end"] as const) {
      const camera: IAutoMovieGrammarCameraObservation = input.camera[boundary];
      const path: string = `${input.id}.camera.${boundary}`;
      assertGrammarPositive(camera.fovY, `${path}.fovY`);
      if (camera.fovY >= 180) throw new Error(`${path}.fovY must be below 180.`);
      assertGrammarPositive(camera.aspect, `${path}.aspect`);
    }

    const subjects: IAutoMovieGrammarSubjectObservation[] = [
      ...input.subjects,
    ].sort(
      (
        a: IAutoMovieGrammarSubjectObservation,
        b: IAutoMovieGrammarSubjectObservation,
      ): number => AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
    const subjectById: Map<string, IAutoMovieGrammarSubjectObservation> =
      new Map();
    for (const subject of subjects) {
      if (subjectById.has(subject.id))
        throw new Error(
          `Film grammar subject id "${subject.id}" is duplicated in "${input.id}".`,
        );
      subjectById.set(subject.id, subject);
      const path: string = `${input.id}.${subject.id}`;
      assertGrammarPositive(subject.height, `${path}.height`);
      if (subject.radius < 0)
        throw new Error(`${path}.radius must be non-negative.`);
    }
    if (
      input.primarySubject !== null &&
      subjectById.has(input.primarySubject) === false
    )
      throw new Error(
        `Primary subject "${input.primarySubject}" is absent from "${input.id}".`,
      );
    let actionAxis: readonly [string, string] | null = null;
    if (input.actionAxis !== null) {
      const [first, second]: readonly [string, string] = input.actionAxis;
      if (first === second)
        throw new Error(`Action axis in "${input.id}" repeats "${first}".`);
      if (subjectById.has(first) === false || subjectById.has(second) === false)
        throw new Error(
          `Action axis in "${input.id}" must reference two observed subjects.`,
        );
      actionAxis =
        AutoMovieEngineText.compareCodeUnits(first, second) <= 0
          ? [first, second]
          : [second, first];
    }
    const styleIntent: AutoMovieGrammarStyleIntent[] = [
      ...(input.styleIntent ?? []),
    ];
    if (new Set(styleIntent).size !== styleIntent.length)
      throw new Error(`styleIntent in "${input.id}" must be unique.`);
    return { ...input, subjects, subjectById, actionAxis, styleIntent };
  }

  /**
   * Fold one beat's action calls into an {@link IAutoMovieShot} through
   * {@link compilePerformance}, gating both sides of the seam.
   *
   * The performing list is `revise.final` when the revise pass produced one and
   * `draft` otherwise. The stages run in order, and the first stage group that
   * reports a violation returns every violation of that group and stops:
   *
   * 1. Input: unique script beat ids, the shot's `lightMotions` against the staged
   *    lights and its polygon body cues against staged rigs, flame cues by
   *    {@link admitPerformShotFlames}, a planned beat, a positive duration,
   *    authored editorial markers, every action by
   *    {@link gatePerformShotActions}, the live camera's moves by
   *    {@link gatePerformShotFrameOverlaps}, same-actor content overlaps by
   *    {@link gatePerformShotRegionOverlaps}, the blocking by
   *    {@link gatePerformShotBlocking}, the cameras by
   *    {@link gatePerformShotCamera}, and then practical surface and surface
   *    graphic tracks against the staged nodes, the registered models and the
   *    live camera that gate chose by {@link admitPerformShotSurfaces}, so a
   *    feed of the shot's own camera is an authoring finding.
   * 2. Launches: each flight is solved and its recoil scheduled by
   *    {@link compilePerformShotLaunches}.
   * 3. Performance: the stage list compiles, stance feet are planted by
   *    {@link plantPerformShotStanceFeet}, every channel a region mask would
   *    drop is reported at the author's `region` (or `onHit`) field, and every
   *    clip must pass `validateMotion` against its rig, both by
   *    {@link gatePerformShotCompiledMotions}.
   * 4. Coupling: per-beat `attachTo` handoffs and staged mounts are baked by
   *    {@link coupleObjects}.
   * 5. Authored object clips are gated by {@link gateAuthoredObjectMotions}.
   * 6. Practical lights bind staged emitters to the final object clips and share
   *    light channel admission with authored clips.
   * 7. Cameras: the live camera's move and each coverage take compile through the
   *    framing grammar, subjects measured by
   *    {@link createPerformShotSubjectFramer}, and any physical clearance
   *    envelope is checked by {@link compileCameraClearanceReports}.
   *
   * A shot with no frame action is locked off on the scene's first camera.
   * Positional targets resolve against every staged placement, cameras
   * included, so an actor may look down the lens, but a camera performs only
   * frame. Only a camera subject may name a formation. The assembled artifact
   * is checked independently and a failure throws as a compilation defect. This
   * does not prove every possible authored failure was located earlier: typed
   * outer containers, generated event-id collisions, mutable callbacks and
   * downstream arithmetic remain distinct exception boundaries.
   */
  export function performShot(
    props: IAutoMoviePerformShotProps,
  ): IAutoMoviePerformedShot {
    const staged: IAutoMovieStagedSetSuccess = props.staged;
    const performance: IAutoMoviePerformance = props.performance;
    const skeleton: (node: string) => IAutoMovieSkeleton | null = props.skeleton;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    function failure(): IAutoMoviePerformedShotFailure {
      return {
        success: false,
        violations: out.items,
      };
    }
    const formationMotions: readonly IAutoMovieFormationMotion[] =
      props.formationMotions ?? [];
    const formationById: Map<string, IAutoMovieCompiledFormation> = new Map(
      (props.formations ?? []).map(
        (
          formation: IAutoMovieCompiledFormation,
        ): [string, IAutoMovieCompiledFormation] => [formation.id, formation],
      ),
    );
    const synthesize: IAutoMovieActionSynthesizer = memoizePerformShotSynthesis(
      props.synthesize,
      props.previous,
    );
    const rotations: Map<string, IAutoMovieQuaternion> = new Map(
      staged.scene.nodes.map(
        (node: IAutoMovieSceneNode): [string, IAutoMovieQuaternion] => [
          node.id,
          node.transform.rotation,
        ],
      ),
    );
    const context: IAutoMovieEnginePerformShotGateContext = {
      out,
      staged,
      performance,
      base:
        performance.revise.final !== null
          ? "$input.revise.final"
          : "$input.draft",
      skeleton,
      hasActorContext: props.hasActorContext,
      gaits: props.gaits,
      nodeIds: new Set(rotations.keys()),
      cameraIds: new Set(
        staged.scene.cameras.map((camera: IAutoMovieCamera): string => camera.id),
      ),
      nodePositions: scenePlacements(staged.scene),
      formationById,
      formationPoints: new Map(
        [...formationById].map(
          ([id, formation]: [string, IAutoMovieCompiledFormation]): [
            string,
            IAutoMovieVector3,
          ] => [
            id,
            AutoMovieEnginePopulationFormation.transformFormationPoint(
              formation.centroid,
              formation.anchor,
              AutoMovieEnginePopulationFormation.sampleFormationMotion(
                formationMotions,
                id,
                0,
              ),
              formation.facingDeg,
            ),
          ],
        ),
      ),
      targetAt: props.targetAt,
    };

    // 1. Input.
    const beat: IAutoMovieScript["beats"][number] | undefined =
      gatePerformShotScript(context, props.script);
    const lightMotions: IAutoMovieClip[] | undefined =
      props.lightMotions === undefined ? undefined : [...props.lightMotions];
    appendLightMotionsArtifact(
      lightMotions,
      "$input.lightMotions",
      new Map(
        staged.scene.lights.map(
          (light: IAutoMovieLight): [string, IAutoMovieLight["type"]] => [
            light.id,
            light.type,
          ],
        ),
      ),
      out.items,
    );
    if (beat === undefined)
      out.push(
        "type",
        "$input.beat",
        `beat "${describeInvalidValue(performance.beat)}" must be one of the script's beats`,
        performance.beat,
      );
    if (performance.duration <= 0)
      out.push(
        "range",
        "$input.duration",
        `shot duration must be > 0 seconds, but was ${describeInvalidValue(performance.duration)}`,
        performance.duration,
      );
    const editorialMarkers: IAutoMovieShot["editorialMarkers"] =
      admitShotEditorialMarkers(
        performance.editorialMarkers,
        performance.duration,
        out.items,
      );
    appendPolygonBodyCuesArtifact(
      props.polygonBodyCues,
      staged.scene.nodes,
      performance.duration,
      out,
      skeleton,
    );
    const polygonBodyCues: IAutoMovieShot["polygonBodyCues"] =
      out.items.length === 0
        ? props.polygonBodyCues?.map(copyPolygonBodyCue)
        : undefined;
    const flames: IAutoMovieShot["flames"] = AutoMovieEngineFlame.admitPerformShotFlames(
      props,
      staged.scene.nodes,
      performance.duration,
      out,
    );
    const actions: IAutoMovieActionCall[] =
      performance.revise.final ?? performance.draft;
    const plan: IAutoMovieEnginePerformShotActionPlan = gatePerformShotActions(
      context,
      actions,
    );
    gatePerformShotFrameOverlaps(context, plan.frames);
    gatePerformShotRegionOverlaps(context, actions, synthesize);
    if (props.blocking !== undefined)
      gatePerformShotBlocking(
        context,
        props.blocking,
        plan.stageActions,
        plan.frames,
      );
    const cameras: IPerformShotCameras = gatePerformShotCamera(context, {
      liveCamera: plan.liveCamera,
      frames: plan.frames,
      coverage: props.blocking?.coverage ?? [],
    });
    // Surfaces come after the camera gate, so a feed of the live camera it chose
    // is refused here as an authoring finding.
    const surfaces: Pick<
      IAutoMovieShot,
      "practicalSurfaces" | "surfaceGraphics" | "fonts"
    > = admitPerformShotSurfaces(
      props,
      staged.scene.nodes,
      performance.duration,
      out,
      {
        ids: context.cameraIds,
        ...(cameras.liveCamera === null ? {} : { shot: cameras.liveCamera }),
      },
    );
    if (out.items.length > 0) return failure();

    // 2. Launches.
    const launched: IPerformShotLaunched = compilePerformShotLaunches(
      context,
      plan,
      synthesize,
      rotations,
    );
    if (out.items.length > 0) return failure();
    const objectMotions: IAutoMovieClip[] = launched.clips;
    const events: IAutoMovieInteractionEvent[] = launched.events;

    // 3. Performance.
    const compiled: IAutoMovieCompiledPerformance = compilePerformance(
      plan.stageActions,
      synthesize,
    );
    const motions: Record<string, IAutoMovieMotion> = compiled.performances;
    const plants: IAutoMoviePerformedShotSuccess["plants"] =
      plantPerformShotStanceFeet(
        {
          staged,
          motions,
          previous: props.previous,
          skeleton,
          jointAxes: props.jointAxes,
          restFrames: props.restFrames,
        },
        { duration: performance.duration, out },
      );
    gatePerformShotCompiledMotions(
      out,
      compiled,
      plan.stageActionPaths,
      skeleton,
    );
    if (out.items.length > 0) return failure();

    // 4. Admitted parent rigs can prepare only their demanded attachment ancestry.
    const coupled: IAutoMovieCoupleObjects.IResult = coupleObjects({
      attachments: plan.attachments,
      mounts: staged.mounts,
      scene: staged.scene,
      motions,
      skeleton,
      jointAxes: props.jointAxes,
      restFrames: props.restFrames,
      prepareRig: prepareSkeletonPoseResolution.run,
      duration: performance.duration,
    });
    objectMotions.push(...coupled.clips);
    events.push(...coupled.events);
    out.items.push(...coupled.violations);
    if (out.items.length > 0) return failure();

    // 5. Authored object clips, once the performed and baked nodes are settled.
    const authored: readonly IAutoMovieClip[] = props.objectMotions ?? [];
    out.items.push(
      ...gateAuthoredObjectMotions({
        scene: staged.scene,
        props: props.props,
        clips: authored,
        baked: objectMotions,
        performed: new Set(Object.keys(motions)),
        duration: performance.duration,
        path: "$input.objectMotions",
      }),
    );
    if (out.items.length > 0) return failure();
    objectMotions.push(...authored);

    // 6. Bind practical lights to the completed object clips.
    const resolvedLightMotions: IAutoMovieClip[] | undefined =
      compilePerformShotPracticalLights(props, objectMotions, lightMotions, out);
    if (out.items.length > 0) return failure();

    // 7. Cameras.
    const liveCamera: string = cameras.liveCamera!;
    const camera: Pick<
      IAutoMovieShot,
      "cameraMotion" | "cameraIntent" | "coverage" | "cameraClearance"
    > = compilePerformShotCameras(context, {
      liveCamera,
      frames: plan.frames,
      coverageJobs: cameras.coverageJobs,
      scope: props.shotId ?? performance.beat,
      frameFormat: props.frameFormat,
      models: props.models,
      formationMotions,
      motions,
      objectMotions,
      rotations,
      runtime: props.cameraClearance,
    });
    if (out.items.length > 0) return failure();

    const footfalls: IAutoMovieFootfall[] = performShotFootfalls(plants);
    // Keys keep their historical order, because the artifact is serialized.
    const shot: IAutoMovieShot = {
      id: props.shotId ?? `shot:${performance.beat}`,
      name: beat!.name,
      scene: staged.scene.id,
      camera: liveCamera,
      cameraMotion: camera.cameraMotion,
      performances: Object.entries(motions).map(
        ([node, motion]: [
          string,
          IAutoMovieMotion,
        ]): IAutoMovieShotPerformance => ({
          node,
          motion: motion.id,
          startOffset: 0,
        }),
      ),
      objectMotions,
      ...(resolvedLightMotions === undefined
        ? {}
        : { lightMotions: resolvedLightMotions }),
      ...surfaces,
      ...(flames === undefined ? {} : { flames }),
      ...(polygonBodyCues === undefined ? {} : { polygonBodyCues }),
      events: [...events].sort(
        (a: IAutoMovieInteractionEvent, b: IAutoMovieInteractionEvent): number =>
          a.time - b.time ||
          EVENT_KIND_ORDER[a.kind] - EVENT_KIND_ORDER[b.kind] ||
          AutoMovieEngineText.compareCodeUnits(a.id, b.id),
      ),
      ...(footfalls.length === 0 ? {} : { footfalls }),
      ...(editorialMarkers === undefined ? {} : { editorialMarkers }),
      cameraIntent: camera.cameraIntent,
      coverage: camera.coverage,
      ...(camera.cameraClearance === undefined
        ? {}
        : { cameraClearance: camera.cameraClearance }),
      duration: performance.duration,
    };

    const assembled: IAutoMovieValidation = AutoMovieEngineValidation.validateShotArtifact(
      shot,
      staged.scene,
      new Set(
        Object.values(motions).map(
          (motion: IAutoMovieMotion): string => motion.id,
        ),
      ),
    );
    if (assembled.success === false)
      throw new Error(
        `performShot produced a shot that violates the shot artifact contract, which is an engine defect rather than an authoring fault: ${assembled.violations
          .slice(0, 5)
          .map(
            (item: IAutoMovieConstraintViolation): string =>
              `${item.kind} at ${item.path}: ${item.expected}`,
          )
          .join("; ")}`,
      );
    return { success: true, shot, motions, plants };
  }

  /**
   * The shot-local interval one action occupies, `[start, end]` in seconds.
   *
   * An `"auto"` duration fills to the shot's end; a numeric one ends at `start
   *
   * - Duration`, clipped to the shot's end. The action's timing is assumed
   *   already gated, so `start` lies inside the shot.
   *
   * @param action The gated action.
   * @param shotDuration The shot's length in seconds.
   * @returns The action's start and end, shot-local seconds.
   */
  export function performShotActionSpan(
    action: IAutoMovieActionCall,
    shotDuration: number,
  ): [number, number] {
    return [
      action.start,
      action.duration === "auto"
        ? shotDuration
        : Math.min(action.start + action.duration, shotDuration),
    ];
  }

  /**
   * The actor ids one action names, as a list.
   *
   * A single id becomes a one-element list and an id list is returned as given;
   * any other value, which the action gate refuses, yields an empty list so the
   * later checks have nothing to iterate. The ids are not validated here.
   *
   * @param action The action as authored.
   * @returns The actor ids, the action's own array when it named a list.
   */
  export function performShotActors(action: IAutoMovieActionCall): string[] {
    return typeof action.actor === "string"
      ? [action.actor]
      : Array.isArray(action.actor)
        ? action.actor
        : [];
  }

  /**
   * Apply one TRS transform to a point: scale per axis, then rotate, then
   * translate, the order a renderer applies a node's transform in.
   *
   * Exported because the same arithmetic places a model's parts for measurement
   * in `computeModelRestExtent` and carries a measured model box out into the
   * world a camera frames it in through {@link nodeSubjectBox}. A second copy is
   * how the box a shot is graded against comes to disagree with the box it was
   * solved from. The rotation is used as given, so a non-unit quaternion
   * distorts the point rather than rotating it.
   *
   * @param transform The transform to apply.
   * @param point The point in the transform's local frame.
   * @returns A new point in the parent frame.
   */
  export function placeTransformedPoint(
    transform: IAutoMovieTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      transform.translation,
      AutoMovieEngineQuaternion.rotateVector(transform.rotation, {
        x: point.x * transform.scale.x,
        y: point.y * transform.scale.y,
        z: point.z * transform.scale.z,
      }),
    );
  }

  /**
   * Pin the stance feet of every gait-bearing or resumed actor clip, replacing
   * the clip in `motions` and returning the world-space plants a later beat can
   * resume.
   *
   * An actor is planted when its clip carries a gait cycle or the previous beat
   * left it opening plants, and it has a rig and a staged node; a static
   * gesture or hold clip keeps its authored key grid. Opening plants are
   * converted from scene world space into the actor's model frame for the
   * solve, and the new plants back into world space, exactly once. With a scene
   * space, its world ground height is carried into the model frame for contact;
   * otherwise the model-space `y = 0` plane is the ground. The conversion
   * assumes the unit-scale, yaw-only actor transform `stageScene` emits. A rig
   * with no recognized foot plants nothing, and its clip is left untouched so a
   * host's own plant measurements are not shadowed. Actors are processed in
   * code-unit order of their ids, which is the order of the returned entries.
   *
   * Shot admission checks scoped actors' sampled root positions and opening
   * pins against their named surfaces. When a grounded window contains a full
   * gait cycle and resolves a foot over eligible support, a plant or the gait's
   * model-ground origin must meet that support. Window changes appear at exact
   * seconds on the sample clock. Empty windows hand grounding to the authored
   * carrier or airborne action and do not plant against the scene-wide
   * surface.
   *
   * @param props.staged The validated stage result.
   * @param props.motions The compiled clips by node id; planted clips replace
   *   theirs.
   * @param props.previous The prior beat's end state, or null.
   * @param props.skeleton Rig lookup; null for a node with no skeleton.
   * @param props.jointAxes Per-node joint axes the renderer uses, when
   *   supplied.
   * @param props.restFrames Per-node rest frames the renderer uses, when
   *   supplied.
   * @param admission Shot duration in seconds and collector for explicit
   *   support. Omission retains ordinary unscoped planting.
   * @returns One entry per planted actor, plants in world metres.
   */
  export function plantPerformShotStanceFeet(
    props: IAutoMoviePlantPerformShotStanceFeet.IProps,
    admission?: IPlantPerformShotStanceFeetAdmission,
  ): IAutoMoviePerformedShotSuccess["plants"] {
    const plants: IAutoMoviePerformedShotSuccess["plants"] = [];
    const previousByNode: Map<string, IAutoMovieBeatEndActorState> = new Map(
      (props.previous?.actors ?? []).map(
        (
          actor: IAutoMovieBeatEndActorState,
        ): [string, IAutoMovieBeatEndActorState] => [actor.node, actor],
      ),
    );
    const space: IAutoMovieStagedSetSuccess["scene"]["space"] | null =
      props.staged.scene.space ?? null;
    const worldGround: ((x: number, z: number) => number) | undefined =
      space === null ? undefined : spaceGround(space);
    const scopes: ReturnType<typeof prepareStageSupport> =
      admission === undefined ? new Map() : prepareStageSupport(props.staged);
    const actors: string[] = [
      ...new Set([...Object.keys(props.motions), ...scopes.keys()]),
    ].sort(AutoMovieEngineText.compareCodeUnits);
    for (const actor of actors) {
      const motion: IAutoMovieMotion | undefined = props.motions[actor];
      let prior: IAutoMovieBeatEndActorState["footPlants"] =
        previousByNode.get(actor)?.footPlants ?? null;
      const scope = scopes.get(actor);
      const gait: IAutoMovieMotion["gaitCycle"] = motion?.gaitCycle;
      const gaitBearing: boolean = gait !== null && gait !== undefined;
      const eligible: boolean =
        motion !== undefined && (prior !== null || gaitBearing);
      if (!eligible && scope === undefined) continue;
      const node: IAutoMovieSceneNode | undefined = props.staged.scene.nodes.find(
        (entry: IAutoMovieSceneNode): boolean => entry.id === actor,
      );
      if (node === undefined) continue;
      const translation: IAutoMovieVector3 = node.transform.translation;
      const rotation: IAutoMovieQuaternion = node.transform.rotation;
      const inverse: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.inverse(rotation);
      function toModel(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, translation),
        );
      }
      function toWorld(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(
          translation,
          AutoMovieEngineQuaternion.rotateVector(rotation, point),
        );
      }

      let support: IAutoMovieTimedGround | undefined;
      const path: string = `$compiled[${JSON.stringify(actor)}].support`;
      let groundEvidence: Map<number, IScopedGaitGround> | undefined;
      if (scope !== undefined && admission !== undefined) {
        const last: number = scope.windowStarts[scope.windowStarts.length - 1]!;
        if (last > admission.duration) {
          admission.out.push(
            "range",
            path,
            "last support window must begin within the shot duration",
            last,
          );
          continue;
        }
        if (scope.at(0, translation) === undefined) prior = null;
        for (const plant of prior ?? []) {
          const floor: number | null | undefined = scope.at(0, plant.position);
          if (
            floor === null ||
            (floor !== undefined &&
              Math.abs(floor - plant.position.y) > STATIC_SUPPORT_HEIGHT_EPSILON)
          )
            admission.out.push(
              "range",
              path,
              `opening plant for ${plant.foot} must still lie on its admitted support`,
              plant.position,
            );
        }

        let failed: boolean = false;
        support = {
          boundaries: scope.boundaries.filter(
            (time: number): boolean =>
              motion !== undefined && time <= motion.duration,
          ),
          at: (
            time: number,
            point: IAutoMovieVector3,
            kind: "root" | "foot",
          ): number | null => {
            const world: IAutoMovieVector3 = toWorld(point);
            const height: number | null | undefined = scope.at(time, world);
            if (height === null && kind === "root" && !failed) {
              admission.out.push(
                "range",
                path,
                "sampled actor trajectory must lie on an eligible support footprint",
                { time, position: world },
              );
              failed = true;
            }
            if (
              gaitBearing &&
              height !== null &&
              height !== undefined &&
              motion !== undefined &&
              time <= motion.duration
            ) {
              const window: number = scope.indexAt(time);
              groundEvidence ??= new Map();
              let evidence: IScopedGaitGround | undefined =
                groundEvidence.get(window);
              if (evidence === undefined) {
                evidence = { low: Infinity, high: -Infinity };
                groundEvidence.set(window, evidence);
              }
              if (kind === "root") {
                const offset: number = world.y - height;
                evidence.low = Math.min(evidence.low, offset);
                evidence.high = Math.max(evidence.high, offset);
              } else evidence.foot ??= { time, position: world, height };
            }
            return height === null || height === undefined
              ? null
              : height - translation.y;
          },
        };

        // The compiled clip may end before the shot. A later support boundary
        // still applies to the actor's held terminal position.
        let terminalRoot: IAutoMovieVector3 | undefined;
        for (const time of scope.boundaries) {
          if (time > admission.duration) break;
          if (motion !== undefined && time <= motion.duration) continue;
          terminalRoot ??=
            motion === undefined
              ? { x: 0, y: 0, z: 0 }
              : (AutoMovieEngineMotionSampling.sampleMotion(
                  motion,
                  motion.duration,
                ).pose.root?.translation ?? {
                  x: 0,
                  y: 0,
                  z: 0,
                });
          support.at(time, terminalRoot, "root");
        }
      }

      const rig: IAutoMovieSkeleton | null = eligible
        ? props.skeleton(actor)
        : null;
      if (motion === undefined) continue;
      if (rig === null) {
        if (support !== undefined)
          for (const time of sampleStanceTimes(
            motion.duration,
            undefined,
            support.boundaries,
          ))
            support.at(
              time,
              AutoMovieEngineMotionSampling.sampleMotion(motion, time).pose.root
                ?.translation ?? {
                x: 0,
                y: 0,
                z: 0,
              },
              "root",
            );
        continue;
      }
      let modelGround: ((x: number, z: number) => number) | undefined;
      if (scope === undefined && worldGround !== undefined) {
        const ground: (x: number, z: number) => number = worldGround;
        modelGround = (x: number, z: number): number => {
          const plan: IAutoMovieVector3 = toWorld({ x, y: 0, z });
          return toModel({ x: plan.x, y: ground(plan.x, plan.z), z: plan.z }).y;
        };
      }
      const jointAxes:
        | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
        | undefined = props.jointAxes?.(actor);
      const restFrames:
        | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
        | undefined = props.restFrames?.(actor);
      const planted: IAutoMoviePlantedFeet =
        AutoMovieEngineMotionPlanting.plantStanceFeet({
          skeleton: rig,
          motion,
          jointAxes,
          restFrames,
          poseResolution: prepareSkeletonPoseResolution.run(
            rig,
            jointAxes,
            restFrames,
          ),
          groundY: modelGround,
          support,
          openingPlants: (prior ?? []).map(
            (
              plant: IAutoMovieBeatEndFootPlant,
            ): Pick<IAutoMovieFootPlant, "foot" | "position"> => ({
              foot: plant.foot,
              position: toModel(plant.position),
            }),
          ),
        });
      if (
        admission !== undefined &&
        scope !== undefined &&
        gait !== null &&
        gait !== undefined &&
        groundEvidence !== undefined
      )
        checkScopedGaitContacts({
          scope,
          period: gait.period,
          duration: motion.duration,
          plants: planted.plants,
          groundEvidence,
          out: admission.out,
          path,
        });
      if (planted.plants.length === 0) continue;
      props.motions[actor] = planted.motion;
      plants.push({
        node: actor,
        plants: planted.plants.map(
          (plant: IAutoMovieFootPlant): IAutoMovieBeatEndFootPlant => ({
            ...plant,
            position: toWorld(plant.position),
            // A velocity turns with the actor but does not move with it.
            ...(plant.touchdown === undefined
              ? {}
              : {
                  touchdown: AutoMovieEngineQuaternion.rotateVector(
                    rotation,
                    plant.touchdown,
                  ),
                }),
          }),
        ),
      });
    }
    return plants;
  }

  /**
   * The stance plant each foot holds at `localTime`, the contact the next beat
   * keeps that foot on.
   *
   * For admitted times and stance bounds, a plant is held when `start <=
   * localTime <= end`, both bounds inclusive. When one foot has several held
   * plants, the one with the latest `start` wins, and a later entry wins an
   * equal-start tie. Feet appear in the order their first held plant appears in
   * `plants`, and each returned plant is the input object itself. `undefined`
   * plants, meaning no plant data was supplied, and a cut where no plant is
   * held both answer `null`. `resolveBeatEnd` and `resolveBeatOpening` store
   * the result as an actor's `footPlants`. This selector does not itself
   * validate interval values; NaN comparisons do not establish the stated
   * containment rule.
   *
   * @param plants Stance runs on the ended beat's local clock, or `undefined`.
   * @param localTime The cut instant on the same clock, in seconds.
   * @returns At most one plant per foot, or `null` when none is held.
   */
  export function plantsAtEnd(
    plants: readonly IAutoMovieBeatEndFootPlant[] | undefined,
    localTime: number,
  ): IAutoMovieBeatEndFootPlant[] | null {
    if (plants === undefined) return null;
    const byFoot: Map<AutoMovieHumanoidBone, IAutoMovieBeatEndFootPlant> =
      new Map();
    for (const plant of plants) {
      if (plant.start > localTime || plant.end < localTime) continue;
      const held: IAutoMovieBeatEndFootPlant | undefined = byFoot.get(plant.foot);
      if (held === undefined || plant.start >= held.start)
        byFoot.set(plant.foot, plant);
    }
    const kept: IAutoMovieBeatEndFootPlant[] = [...byFoot.values()];
    return kept.length === 0 ? null : kept;
  }

  /**
   * A forward-only playback resolver for a non-decreasing query clock, turning
   * repeated random-access searches into one sweep over frames and entries.
   *
   * Entry starts never decrease for a sequence that passed `cutSequence`; a
   * transition as long as the previous entry's played span makes two adjacent
   * starts equal, and the timeline tiles `[0, runtime)` with no gaps. The
   * cursor advances while the next entry's `start <= seconds`, so among equal
   * starts it lands on the highest index, the last entry whose span contains
   * the instant, which is the same live entry {@link resolveFromTimeline}'s
   * binary search picks; both build the sample with {@link playbackSampleAt}, so
   * the samples are identical.
   *
   * The returned function keeps the live index between calls. Passing a time
   * earlier than the previous call does not move the cursor back and returns a
   * wrong sample; use {@link resolveFromTimeline} for random access.
   * `playbackFrameSamples` drives it once per output frame in order.
   *
   * @param sequence The sequence the timeline was built from.
   * @param timeline The timeline of `sequence`, from `sequenceTimeline`.
   * @returns A resolver from output seconds to the on-screen sample.
   */
  export function playbackCursor(
    sequence: IAutoMovieSequence,
    timeline: IAutoMoviePlaybackTimeline,
  ): (seconds: number) => IAutoMoviePlaybackSample {
    const entries: readonly IAutoMoviePlaybackEntry[] = timeline.entries;
    let live: number = 0;
    return (seconds: number): IAutoMoviePlaybackSample => {
      while (live + 1 < entries.length && entries[live + 1]!.start <= seconds)
        ++live;
      return playbackSampleAt(sequence, entries, entries[live]!, seconds);
    };
  }

  /**
   * Locate the last prepared playback entry starting at or before the output
   * second, or strictly before with `includeStart` false.
   *
   * A nonempty admitted layout has nondecreasing starts. Equal starts select
   * the latest entry, as the forward playback cursor does. Before the first
   * start, returns the first entry.
   */
  export function playbackEntryAt(
    entries: readonly IAutoMoviePlaybackEntry[],
    seconds: number,
    includeStart: boolean = true,
  ): IAutoMoviePlaybackEntry {
    let low: number = 0;
    let high: number = entries.length - 1;
    while (low < high) {
      const middle: number = Math.ceil((low + high) / 2);
      const start: number = entries[middle]!.start;
      if (start < seconds || (includeStart && start === seconds)) low = middle;
      else high = middle - 1;
    }
    return entries[low]!;
  }

  /**
   * The shot-local second an entry shows at an output second: its offset plus
   * its playback rate, 1 when omitted, times the output seconds since its
   * start.
   *
   * The map is affine and defined at any output second, so a caller may read an
   * entry's clock at sub-frame instants inside its span. It does not check that
   * the instant lies in the entry's span.
   *
   * @param entry An entry of a playback timeline.
   * @param seconds Output-clock seconds.
   * @returns Shot-local seconds.
   */
  export function playbackEntryTime(
    entry: IAutoMoviePlaybackEntry,
    seconds: number,
  ): number {
    return entry.offset + (seconds - entry.start) * (entry.playbackRate ?? 1);
  }

  /**
   * The whole film as one on-screen sample per output frame.
   *
   * There are `round(runtime × fps)` frames sampled at `i / fps`, the same
   * schedule as the render plan's frameTimes. For a feasible nonempty frame
   * population, the final scheduled instant precedes runtime up to floating
   * rounding. A render host drives its per-frame capture from this list: pose
   * the live shot's scene at `time`, blend the outgoing tail when a dissolve is
   * in flight, and write the frame. A non-positive `fps` throws an `Error`, and
   * {@link sequenceTimeline} throws for a sequence it cannot lay out, such as an
   * empty one or an unknown shot. Frame storage is uncapped; an excessive count
   * can exceed Array.from's allocation limits.
   *
   * @param sequence The cut to play.
   * @param shots The compiled shots the cut references.
   * @returns One sample per output frame, in frame order.
   */
  export function playbackFrameSamples(
    sequence: IAutoMovieSequence,
    shots: IAutoMovieShot[],
  ): IAutoMoviePlaybackSample[] {
    if (sequence.fps <= 0)
      throw new Error(`sequence fps must be > 0, but was ${sequence.fps}`);
    const timeline: IAutoMoviePlaybackTimeline = sequenceTimeline(
      sequence,
      shots,
    );
    const count: number = Math.round(timeline.runtime * sequence.fps);
    const cursor: (seconds: number) => IAutoMoviePlaybackSample = playbackCursor(
      sequence,
      timeline,
    );
    return Array.from(
      { length: count },
      (_: unknown, index: number): IAutoMoviePlaybackSample =>
        cursor(index / sequence.fps),
    );
  }

  /**
   * The shots a picture of a sequence draws at one output instant, outgoing
   * first, each with its compositing weight.
   *
   * The live entry and the sample are those `resolveFromTimeline` gives, so
   * they equal what `playbackCursor` gives in a forward sweep. Outside a
   * transition the live entry is drawn alone at weight 1. Inside one, with
   * `alpha` the sample's progress, the layers follow `IAutoMovieTransition`:
   *
   * - `crossDissolve`: the outgoing tail at `1 - alpha` and the live entry at
   *   `alpha`;
   * - `fade`: before the midpoint, the outgoing tail alone at `1 - 2 × alpha`;
   *   from the midpoint on, the live entry alone at `2 × alpha - 1`, so the
   *   midpoint itself is the live entry at weight 0, black.
   *
   * `1 - alpha` and `alpha` add to exactly 1 in binary64 for every `alpha` in
   * `[0, 1)`, which the dissolve compositor's complementary-weight check needs.
   * Each layer's time is its entry's clock at `seconds`. The precondition is
   * `resolveFromTimeline`'s: a timeline from a sequence that passed
   * `cutSequence`.
   *
   * @param sequence The cut the timeline was built from.
   * @param timeline The cut laid onto the output clock.
   * @param seconds Output-clock seconds.
   * @returns One or two new layers, outgoing first.
   */
  export function playbackLayersAt(
    sequence: IAutoMovieSequence,
    timeline: IAutoMoviePlaybackTimeline,
    seconds: number,
  ): IAutoMoviePlaybackLayer[] {
    const live: IAutoMoviePlaybackEntry = playbackEntryAt(
      timeline.entries,
      seconds,
    );
    const sample: IAutoMoviePlaybackSample = playbackSampleAt(
      sequence,
      timeline.entries,
      live,
      seconds,
    );
    function incoming(weight: number): IAutoMoviePlaybackLayer {
      return {
        entry: live.entry,
        shot: sample.shot,
        time: sample.time,
        weight,
        live: true,
      };
    }
    if (sample.blend === null) return [incoming(1)];
    const blend: IAutoMoviePlaybackSample.IBlend = sample.blend;
    function outgoing(weight: number): IAutoMoviePlaybackLayer {
      return {
        entry: live.entry - 1,
        shot: blend.shot,
        time: blend.time,
        weight,
        live: false,
      };
    }
    if (blend.kind === "crossDissolve")
      return [outgoing(1 - blend.alpha), incoming(blend.alpha)];
    return blend.alpha < 0.5
      ? [outgoing(1 - 2 * blend.alpha)]
      : [incoming(2 * blend.alpha - 1)];
  }

  /**
   * Turn one live timeline entry into the on-screen sample at an output
   * instant.
   *
   * The sample is the live shot at `playbackEntryTime(live, seconds)`, `offset
   *
   * - (seconds - start) * rate`with an omitted rate equal to 1. Inside the live
   *   entry's incoming transition, that is while`seconds - start`is less than
   *   the transition's duration, it also carries the previous entry's tail
   *   as`blend`, at that entry's own local time, with the transition's kind and
   *   its progress `alpha = (seconds - start) / duration`. The caller picks the
   *   live entry; a transition on the first entry is refused by
   *   `sequenceTimeline`, so the previous entry always exists when a blend is
   *   built.
   *
   * @param sequence The sequence the timeline was built from.
   * @param entries The timeline's entries, in sequence order.
   * @param live The entry live at `seconds`.
   * @param seconds Output-clock seconds.
   * @returns A new sample.
   */
  export function playbackSampleAt(
    sequence: IAutoMovieSequence,
    entries: readonly IAutoMoviePlaybackEntry[],
    live: IAutoMoviePlaybackEntry,
    seconds: number,
  ): IAutoMoviePlaybackSample {
    const transition: IAutoMovieTransition | null =
      sequence.shots[live.entry]!.transition;
    const elapsed: number = seconds - live.start;
    let blend: IAutoMoviePlaybackSample["blend"] = null;
    if (transition !== null && elapsed < transition.duration) {
      const outgoing: IAutoMoviePlaybackEntry = entries[live.entry - 1]!;
      blend = {
        shot: outgoing.shot,
        time: playbackEntryTime(outgoing, seconds),
        alpha: elapsed / transition.duration,
        kind: transition.kind,
      };
    }
    return {
      shot: live.shot,
      time: playbackEntryTime(live, seconds),
      blend,
    };
  }

  /**
   * The layer a picture shows most of: the one with the larger weight among the
   * layers `playbackLayersAt` gives, the incoming live layer on a tie.
   *
   * Every per-frame record keyed to "the shot at this frame" follows it, so a
   * caption, a pose or a mask names the shot the picture shows: during a fade
   * the outgoing shot until the midpoint and the incoming one from it, during a
   * cross dissolve the outgoing shot before the midpoint and the incoming one
   * from it, and outside a transition the live shot.
   *
   * @param layers One or two layers of one instant, as `playbackLayersAt` gives
   *   them.
   * @returns The shown layer.
   * @throws When `layers` is empty.
   */
  export function playbackShownLayer(
    layers: readonly IAutoMoviePlaybackLayer[],
  ): IAutoMoviePlaybackLayer {
    let shown: IAutoMoviePlaybackLayer | undefined;
    for (const layer of layers)
      if (
        shown === undefined ||
        layer.weight > shown.weight ||
        (layer.weight === shown.weight && layer.live)
      )
        shown = layer;
    if (shown === undefined)
      throw new Error("playbackShownLayer: an instant draws at least one layer");
    return shown;
  }

  /**
   * The box one staged point occupies, given the vertical extent of what stands
   * there.
   *
   * `extent` is in metres relative to the point and carries its own floor, so a
   * subject whose span begins above its node origin is boxed where it is rather
   * than at the placement it hangs from. The box is horizontally degenerate,
   * because a placement is a point and a height is not a width: this is the
   * shape of a subject nothing could be measured for, a node with no compiled
   * model whose span is its rig's or the stand-in's. {@link nodeSubjectBox}
   * boxes a subject with horizontal geometry from its measured extent; its
   * zero-width shape test also routes measured vertical segments here without
   * distinguishing them from unmeasured stand-ins.
   *
   * @param point World point the subject stands at, in metres.
   * @param extent Vertical span relative to `point`, in metres.
   * @returns A new world box, zero wide on X and Z.
   */
  export function pointSubjectBox(
    point: IAutoMovieVector3,
    extent: IAutoMoviePointSubjectBox.IExtent,
  ): IAutoMovieSubjectBox {
    return {
      min: { x: point.x, y: point.y + extent.min, z: point.z },
      max: { x: point.x, y: point.y + extent.max, z: point.z },
    };
  }

  /**
   * Build a playback layout and the shot index shared by frame, event and
   * editorial marker consumers.
   *
   * The sequence must have passed cutSequence: source trims, playback rates and
   * output overlaps already fit their respective clocks. This preparation still
   * refuses empty cuts, duplicate supplied shot ids, missing referenced shots,
   * a first-entry transition and nondefault rates that cannot produce a
   * representable output interval. Extra supplied shots are indexed but do not
   * add playback entries.
   *
   * @returns The output-clock timeline and its unambiguous supplied-shot index.
   */
  export function preparePlaybackTimeline(
    sequence: IAutoMovieSequence,
    shots: readonly IAutoMovieShot[],
  ): IAutoMoviePreparePlaybackTimeline.IResult {
    if (sequence.shots.length === 0)
      throw new Error(`sequence "${sequence.id}" must contain at least one shot`);
    const shotById: Map<string, IPreparePlaybackTimelineShotByIdEntry> =
      new Map();
    shots.forEach((shot: IAutoMovieShot, index: number): void => {
      const existing: IPreparePlaybackTimelineExisting | undefined = shotById.get(
        shot.id,
      );
      if (existing !== undefined)
        throw new Error(
          `shot id "${shot.id}" is duplicated at shots[${index}].id; first declared at shots[${existing.index}].id`,
        );
      shotById.set(shot.id, { shot, index });
    });
    const entries: IAutoMoviePlaybackEntry[] = [];
    let cursor: number = 0;
    sequence.shots.forEach(
      (entry: IAutoMovieSequenceEntry, index: number): void => {
        if (index === 0 && entry.transition !== null)
          throw new Error(
            "sequence.shots[0].transition has nothing to transition from",
          );
        const found: IPreparePlaybackTimelineFound | undefined = shotById.get(
          entry.shot,
        );
        if (found === undefined)
          throw new Error(
            `sequence shot "${entry.shot}" at sequence.shots[${index}].shot was not provided`,
          );
        const rate: number =
          entry.playbackRate === undefined ? 1 : entry.playbackRate;
        const played: number =
          (entry.trim?.duration ?? found.shot.duration) / rate;
        const start: number = cursor - (entry.transition?.duration ?? 0);
        const end: number = start + played;
        if (rate !== 1 && (rate <= 0 || played <= 0 || end <= start))
          throw new Error(
            `sequence.shots[${index}].playbackRate must be positive and produce a representable output span`,
          );
        entries.push({
          entry: index,
          shot: entry.shot,
          start,
          played,
          offset: entry.trim?.start ?? 0,
          ...(rate === 1 ? {} : { playbackRate: rate }),
        });
        cursor = end;
      },
    );
    return { timeline: { entries, runtime: cursor }, shotById };
  }

  /**
   * Map one non-negative film-frame boundary onto a destination integer clock,
   * such as audio samples or WebVTT milliseconds.
   *
   * The boundary of frame `f` at rate `n/d` lies at `f·d/n` seconds, so its
   * tick on a `ticksPerSecond` clock is `f·d·ticksPerSecond / n`, rounded once.
   * `nearest` sends an exact half tick upward, and `floor` and `ceiling` are
   * the caller's explicit choices. A frame that is not a non-negative safe
   * integer, a clock rate that is not a positive safe integer, an invalid frame
   * rate, and a tick beyond `Number.MAX_SAFE_INTEGER` each throw an `Error`.
   *
   * @param props.frame Film-frame boundary index, a non-negative safe integer.
   * @param props.frameRate The film's frame rate as an exact ratio.
   * @param props.ticksPerSecond Destination clock rate, a positive safe
   *   integer.
   * @param props.rounding How a boundary between two ticks is resolved.
   * @returns The boundary's tick on the destination clock.
   */
  export function productionFrameBoundaryToGridTick(
    props: IAutoMovieProductionFrameBoundaryToGridTick.IProps,
  ): number {
    if (props.frame < 0)
      throw new Error(
        `Production frame boundary ${props.frame} must be a nonnegative safe integer.`,
      );
    if (props.ticksPerSecond <= 0)
      throw new Error(
        `Destination clock ${props.ticksPerSecond} must be a positive safe integer.`,
      );
    const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
      props.frameRate,
    );
    const numerator: bigint =
      BigInt(props.frame) *
      BigInt(rate.denominator) *
      BigInt(props.ticksPerSecond);
    const denominator: bigint = BigInt(rate.numerator);
    const tick: bigint =
      props.rounding === "floor"
        ? numerator / denominator
        : props.rounding === "ceiling"
          ? (numerator + denominator - 1n) / denominator
          : roundProductionGridTick(numerator, denominator);
    if (tick > BigInt(Number.MAX_SAFE_INTEGER))
      throw new Error(
        `Production frame boundary ${props.frame} exceeds the safe ${props.ticksPerSecond}-tick destination clock.`,
      );
    return Number(tick);
  }

  /**
   * Map one non-negative film-frame boundary to seconds on the film clock.
   *
   * The boundary of frame `f` at rate `n/d` lies at `f·d/n` seconds. The rate
   * is reduced to lowest terms first, so two spellings of one rate give the
   * same bits, and the result is the correctly rounded double of that ratio
   * while `f·d` stays within `Number.MAX_SAFE_INTEGER`; beyond it the product
   * itself rounds. Callers that compare a time with a frame boundary read it
   * here, so they all compare against the same double. A frame that is not a
   * non-negative safe integer, and an invalid frame rate, throw an `Error`.
   *
   * @param props.frame Film-frame boundary index, a non-negative safe integer.
   * @param props.frameRate The film's frame rate as an exact ratio.
   * @returns The boundary's time in seconds.
   */
  export function productionFrameBoundaryToSeconds(
    props: IAutoMovieProductionFrameBoundaryToSeconds.IProps,
  ): number {
    if (props.frame < 0)
      throw new Error(
        `Production frame boundary ${props.frame} must be a nonnegative safe integer.`,
      );
    const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
      props.frameRate,
    );
    return (props.frame * rate.denominator) / rate.numerator;
  }

  /**
   * Map one positive film-frame interval onto a destination integer clock, and
   * refuse an interval the clock cannot represent.
   *
   * Both boundaries go through {@link productionFrameBoundaryToGridTick} with
   * the same rounding, so adjacent intervals share their boundary tick and tile
   * the destination clock without gaps or overlaps. An interval whose end frame
   * is not after its start frame throws an `Error`, and so does one whose two
   * boundaries land on the same tick, because a caption or sound region with no
   * duration on its own clock is not a delivered interval. Every error of the
   * boundary map passes through.
   *
   * @param props.startFrame First film frame of the interval, inclusive.
   * @param props.endFrame Film frame after the last one, exclusive.
   * @param props.frameRate The film's frame rate as an exact ratio.
   * @param props.ticksPerSecond Destination clock rate, a positive safe
   *   integer.
   * @param props.rounding How a boundary between two ticks is resolved.
   * @returns The interval's start and end ticks, end exclusive.
   */
  export function productionFrameIntervalToGridTicks(
    props: IAutoMovieProductionFrameIntervalToGridTicks.IProps,
  ): IAutoMovieProductionFrameIntervalToGridTicks.IResult {
    if (props.endFrame <= props.startFrame)
      throw new Error(
        `Production interval ${props.startFrame}..${props.endFrame} must have a positive frame duration.`,
      );
    const start: number = productionFrameBoundaryToGridTick({
      frame: props.startFrame,
      frameRate: props.frameRate,
      ticksPerSecond: props.ticksPerSecond,
      rounding: props.rounding,
    });
    const end: number = productionFrameBoundaryToGridTick({
      frame: props.endFrame,
      frameRate: props.frameRate,
      ticksPerSecond: props.ticksPerSecond,
      rounding: props.rounding,
    });
    if (end <= start)
      throw new Error(
        `Production interval ${props.startFrame}..${props.endFrame} collapses to ${start}..${end} on the ${props.ticksPerSecond}-tick destination clock.`,
      );
    return { start, end };
  }

  /**
   * The layers one render pass draws for one film frame.
   *
   * Beauty is alpha-composited, so the `beauty` pass gets every layer with its
   * weight. A structural guide pass carries classifications or geometric
   * fields, where linearly blending pixels invents values no layer holds, so it
   * gets only the heaviest layer, with weight `1`; on an exact tie the later
   * layer wins, which is the incoming shot because
   * `sampleProductionRenderFrame` lists the outgoing layer first. Every result
   * is a deep copy, so a caller mutating it cannot alter the frame another pass
   * reads. A guide pass over an empty layer list throws a `TypeError`; a
   * sampled film frame always has at least one.
   *
   * @param frame The sampled film frame, layers in outgoing-then-incoming
   *   order.
   * @param pass The render pass being drawn.
   * @returns New layers for the pass: all of them for beauty, one otherwise.
   */
  export function productionRenderLayersForPass<Layer extends IAutoMovieFilmBeautyLayer>(
    frame: IAutoMovieProductionRenderLayersForPass.IFrame<Layer>,
    pass: AutoMovieGuidePass,
  ): Array<Omit<Layer, "weight"> & IAutoMovieFilmBeautyLayer> {
    if (pass === "beauty")
      return frame.layers.map((layer: Layer): Layer => structuredClone(layer));
    const selected: Layer = frame.layers.reduce(
      (held: Layer, candidate: Layer): Layer =>
        candidate.weight >= held.weight ? candidate : held,
    );
    return [{ ...structuredClone(selected), weight: 1 }];
  }

  /**
   * Project a world point into the delivered frame's normalized device
   * coordinates.
   *
   * The camera looks down its local −Z, as glTF cameras do, so `depth =
   * −localZ` is positive in front of the lens, and NDC is `local / (depth ·
   * halfY)` vertically and `local / (depth · halfY · aspect)` horizontally.
   * With a crop, NDC is rescaled so the crop window spans `[−1, 1]` on both
   * axes; without one, the whole gate does. Behind the lens (`depth <= 0`) the
   * NDC is meaningless and at `depth = 0` it is infinite or `NaN`: this never
   * clamps, and the caller reads `depth`, the near and far bounds and the `[−1,
   * 1]` rectangle to decide. A malformed crop throws the `RangeError` of
   * {@link deliveryCropNdc}.
   *
   * @param camera Camera placement, looking down its local −Z.
   * @param point World point in metres.
   * @param halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param aspect Frame width over height.
   * @param crop Delivery crop, or the whole gate when omitted.
   * @returns NDC on both axes and the viewing depth in metres.
   */
  export function projectToNdc(
    camera: IAutoMovieResolvedCamera,
    point: IAutoMovieVector3,
    halfY: number,
    aspect: number,
    crop?: IAutoMovieDeliveryCrop,
  ): IAutoMovieProjectToNdc.IResult {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(camera.rotation),
      AutoMovieEngineVector3.subtract(point, camera.position),
    );
    const depth: number = -local.z;
    const ndcX: number = local.x / (depth * halfY * aspect);
    const ndcY: number = local.y / (depth * halfY);
    const gate: IAutoMovieDeliveryCropNdc = deliveryCropNdc(crop);
    if (gate.whole) return { ndcX, ndcY, depth };
    return {
      ndcX: (ndcX - (gate.left + gate.right) / 2) / gate.width,
      ndcY: (ndcY - (gate.bottom + gate.top) / 2) / gate.height,
      depth,
    };
  }

  /**
   * The world frame a placement relation anchors to, or `null` when it has
   * none.
   *
   * This is the relative-transform half of placement: a source that wants
   * twelve chairs around a table asks for the table's `stack-top` frame once
   * and offsets from it in a loop, instead of typing twelve world positions
   * that stop being right the moment the table moves. Each target kind answers
   * as follows:
   *
   * - `prop-affordance`: the affordance's frame under the staged piece's
   *   transform; `null` when the prop, its staged piece or the affordance is
   *   missing.
   * - `element`: the element's rest-pose world transform.
   * - `boundary`: the rest-pose world transform of its first realizing element.
   * - `opening`: the rest-pose world transform of its filling element; `null` for
   *   an open cut.
   * - `surface`: a point inside the widest convex piece of the patch, at the
   *   patch's height there, with identity rotation and unit scale; `null` for a
   *   patch with no area.
   * - `space`: always `null`, because a region has no frame.
   *
   * A building target also answers `null` when its environment, element or
   * record is missing or an element's parent chain is missing or cyclic. Rest
   * pose means operating states are ignored: an anchor on a door is where the
   * door hangs, not where it swings to. Lookups take the first record of a
   * given id; two records sharing one id is a contradiction
   * {@link validatePropPlacements} refuses by name, so resolving it a second
   * time here would report the same defect in a worse place.
   *
   * The composed affine matrix is returned as a decomposed TRS with normalized
   * rotation. Rotations combined with nonuniform parent scales can introduce
   * shear that this representation does not preserve; the result is not a
   * general affine anchor matrix. Matrix4.decompose can throw when derived
   * affine arithmetic cannot produce a finite frame; null covers the stated
   * missing/cyclic/absent-face cases, not every numerical failure.
   *
   * @param props.target The relation target to anchor to.
   * @param props.environments The buildings a building target may name.
   * @param props.props The prop registry a prop-affordance target may name.
   * @param props.set The staged set pieces that place those props.
   * @returns The anchor's world transform with a unit rotation, or `null`.
   */
  export function propAnchorFrame(
    props: IAutoMoviePropAnchorFrame.IProps,
  ): IAutoMovieTransform | null {
    const target: IAutoMoviePropRelationTarget = props.target;
    if (target.kind === "prop-affordance") {
      const spec: IAutoMoviePropSpec | undefined = (props.props ?? []).find(
        (prop: IAutoMoviePropSpec): boolean => prop.node === target.prop,
      );
      const piece: IAutoMovieStageSetPiece | undefined = (props.set ?? []).find(
        (item: IAutoMovieStageSetPiece): boolean => item.node === target.prop,
      );
      const affordance: IAutoMovieAffordance | undefined =
        spec?.model.affordances?.find(
          (candidate: IAutoMovieAffordance): boolean =>
            candidate.id === target.affordance,
        );
      if (spec === undefined || piece === undefined || affordance === undefined)
        return null;
      return transformOf(
        AutoMovieEngineMatrix4.multiply(
          AutoMovieEngineStaging.setPieceMatrix(piece),
          AutoMovieEngineMatrix4.compose(
            affordance.frame.translation,
            affordance.frame.rotation,
            affordance.frame.scale,
          ),
        ),
      );
    }
    const environment: IAutoMovieBuiltEnvironment | undefined =
      props.environments.find(
        (candidate: IAutoMovieBuiltEnvironment): boolean =>
          candidate.id === target.environment,
      );
    if (environment === undefined) return null;
    switch (target.kind) {
      case "space":
        return null;
      case "element":
        return elementFrame(environment, target.element);
      case "boundary": {
        const boundary: IAutoMovieBuiltBoundary | undefined =
          environment.boundaries.find(
            (candidate: IAutoMovieBuiltBoundary): boolean =>
              candidate.id === target.boundary,
          );
        const element: string | undefined = boundary?.elements[0];
        return element === undefined ? null : elementFrame(environment, element);
      }
      case "opening": {
        const opening: IAutoMovieBuiltOpening | undefined =
          environment.openings.find(
            (candidate: IAutoMovieBuiltOpening): boolean =>
              candidate.id === target.opening,
          );
        const fill: string | null = opening?.fill ?? null;
        return fill === null ? null : elementFrame(environment, fill);
      }
      case "surface": {
        const entry: IAutoMovieBuiltSurface | undefined =
          environment.surfaces.find(
            (candidate: IAutoMovieBuiltSurface): boolean =>
              candidate.surface.id === target.surface,
          );
        if (entry === undefined) return null;
        // The anchor has to be on the patch, and a vertex mean is not: the mean
        // of an L-shaped plate's corners falls in its notch, and the mean of a
        // holed slab's falls down the atrium.
        const anchor: IPropAnchorFrameAnchor | null =
          AutoMovieEngineSpace.footprintInteriorPoint(
            AutoMovieEngineSpace.surfaceFootprint(entry.surface),
          );
        if (anchor === null) return null;
        return AutoMovieEngineTransform.of(
          {
            x: anchor.x,
            y: surfaceHeightAt(entry.surface, anchor.x, anchor.z),
            z: anchor.z,
          },
          { x: 0, y: 0, z: 0, w: 1 },
        );
      }
    }
  }

  /**
   * Every opening and connector a world volume intrudes on, openings first,
   * each group in declaration order.
   *
   * An opening is measured through the element that fills it, at its rest pose:
   * the fill's model parts, placed under its rest world matrix, bound the hole.
   * An open cut (`fill: null`), a fill that draws no model or whose model lives
   * outside the record, and a fill whose parent chain is missing or cyclic are
   * reported by neither this query nor the validator, because a passage nothing
   * measures cannot be proven blocked and guessing where the hole is would be
   * worse than saying nothing. A model present in the record but without
   * measurable vertices instead receives builtPlacedPartBoxes' degenerate box
   * at the staged fill element's world origin; this query preserves that
   * fallback.
   *
   * A connector is swept from its own route: each segment's box widens by half
   * the usable width horizontally and rises by the clear height, which is the
   * volume a body traversing it needs. A varying section is read at the
   * segment's ends and at every section station inside it, and the segment
   * takes the widest width and tallest clearance among them, so the box stays
   * an outer bound of the tapering corridor. A connector that states no
   * section, or whose route has no length, sweeps nothing: an unstated width is
   * not a width of zero, and `validateBuiltEnvironment` refuses that record on
   * its own path.
   *
   * Intrusion is {@link propBoundsOverlap}, so a volume that only touches a
   * passage does not block it.
   *
   * @param props.environment The building whose passages are checked.
   * @param props.bounds The intruding world volume, in metres.
   * @returns One blockage per intruded passage.
   */
  export function propBlockedPassages(
    props: IAutoMoviePropBlockedPassages.IProps,
  ): IAutoMoviePassageBlockage[] {
    return createPropPassageBlocker(props.environment)(props.bounds);
  }

  /**
   * Whether two axis-aligned world volumes share interior space.
   *
   * Contact is not occupancy: two boxes that meet exactly on a face, an edge or
   * a corner do not overlap, which lets a lamp stand on a table top without the
   * table reporting that the lamp is inside it. A box flat on one axis still
   * overlaps a box whose interior strictly contains that plane, but never one
   * that only reaches it, and a `NaN` coordinate makes the answer false. The
   * prop placement gate, the building placement-overlap queries and the
   * service-network gates all judge intrusion by this one test.
   *
   * @param left One world box, in metres.
   * @param right The other world box, in metres.
   * @returns True when, on every axis, each box's minimum lies strictly below
   *   the other's maximum.
   */

  /**
   * Whether one axis of a declared prop volume is a real extent: both bounds
   * finite and the minimum strictly below the maximum.
   *
   * A flat or inverted axis encloses no volume, so a footprint or clearance box
   * failing it can be neither contained, borne nor overlapped. The prop
   * placement gate reports a failing axis by its path and measures only props
   * whose every declared box passes, so the report and the measurement read one
   * rule.
   *
   * @param box A declared footprint or clearance box, in metres.
   * @param axis The axis to judge.
   * @returns True only for finite bounds with min < max on that axis.
   */
  export function propBoxAxisIsSound(
    box: IAutoMoviePropBox,
    axis: "x" | "y" | "z",
  ): boolean {
    return box.min[axis] < box.max[axis];
  }

  /** Test whether two world-space prop boxes overlap strictly along every axis. */
  export function propBoundsOverlap(
    left: IAutoMoviePropBox,
    right: IAutoMoviePropBox,
  ): boolean {
    return (
      left.min.x < right.max.x &&
      left.max.x > right.min.x &&
      left.min.y < right.max.y &&
      left.max.y > right.min.y &&
      left.min.z < right.max.z &&
      left.max.z > right.min.z
    );
  }

  /**
   * The world-axis-aligned keep-out volumes one staged prop declares, one per
   * `placement.clearance` entry in declaration order, each keeping its id.
   *
   * Each model-local box goes through the piece's full staged transform, so a
   * rotated prop's keep-out widens rather than being re-fitted. Every declared
   * box is transformed, including one whose bounds the validator rejects:
   * filtering here would hide a malformed volume from a source-side search
   * instead of letting `validatePropPlacements` name it. A prop with no
   * placement or no clearance answers an empty list.
   *
   * @param props.prop The prop's registry entry.
   * @param props.piece The set piece that stages it.
   * @returns New world boxes in metres, one per declared clearance.
   */
  export function propClearanceBounds(
    props: IAutoMoviePropClearanceBounds.IProps,
  ): IAutoMoviePropClearanceBounds[] {
    const matrix: number[] = AutoMovieEngineStaging.setPieceMatrix(props.piece);
    return (props.prop.placement?.clearance ?? []).map(
      (clearance: IAutoMovieClearanceBox): IAutoMoviePropClearanceBounds => ({
        id: clearance.id,
        ...transformedBoxBounds(clearance, matrix),
      }),
    );
  }

  /**
   * The world-axis-aligned volume one staged prop occupies.
   *
   * A declared `placement.footprint` wins because it is the prop's own
   * statement of what it takes up; otherwise the bound is derived from the
   * prop's own model parts, each placed under its part transform and read
   * through `tessellate` for a primitive. Either way the volume travels through
   * the piece's full staged transform before the world bound is taken, so a
   * rotated prop widens rather than being re-fitted to its local box.
   *
   * Those parts are the prop's geometry, not necessarily what a viewer draws. A
   * prop citing an external appearance keeps its registered deterministic
   * proxy; this engine query does not open imported asset bytes. An explicit
   * footprint states the use volume when the proxy is too crude. If no part
   * carries a vertex, builtPlacedPartBoxes returns a zero box at the staged
   * piece's world origin.
   *
   * @param props.prop The prop's registry entry.
   * @param props.piece The set piece that stages it.
   * @returns A new world box in metres.
   */
  export function propOccupancyBounds(
    props: IAutoMoviePropOccupancyBounds.IProps,
  ): IAutoMoviePropBox {
    const matrix: number[] = AutoMovieEngineStaging.setPieceMatrix(props.piece);
    const footprint: IAutoMoviePropBox | null =
      props.prop.placement?.footprint ?? null;
    if (footprint !== null) return transformedBoxBounds(footprint, matrix);
    return unionSubjectBoxes(AutoMovieEngineBuiltEnvironment.placedPartBoxes(props.prop.model, matrix))!;
  }

  /**
   * Whether a world volume lies inside a logical space or the spaces below it.
   *
   * Each of the box's eight corners must lie in some space of the subtree, read
   * through `builtSpaceContainsPoint`, the same per-space rule
   * `builtEnvironmentContainsPoint` folds. The corners may lie in different
   * child spaces, and because only corners are tested, a box whose corners are
   * inside a non-convex space while its middle crosses a notch is accepted.
   *
   * A subtree that states no volume at all locates nothing, so it excludes
   * nothing and the answer is `true`: a purely semantic container such as "the
   * west wing" is a name, not a boundary, and refusing props inside it would
   * invent a geometric claim the author never made. An undeclared space throws
   * the `Error` of `requireBuiltSpace`. The prop placement gate and the service
   * network gate judge `in-space` containment with it.
   *
   * @param props.environment The building that declares the space.
   * @param props.space Id of the logical space.
   * @param props.bounds World volume to test, in metres.
   * @returns True when every corner is inside, or the subtree states no volume.
   */
  export function propSpaceContainsBounds(
    props: IAutoMoviePropSpaceContainsBounds.IProps,
  ): boolean {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(props.environment, props.space);
    const included: Set<string> = AutoMovieEngineBuiltEnvironment.spaceSubtree(
      props.environment.spaces,
      props.space,
    );
    const subtree: IAutoMovieBuiltSpace[] = props.environment.spaces.filter(
      (space: IAutoMovieBuiltSpace): boolean => included.has(space.id),
    );
    if (!subtree.some(AutoMovieEngineBuiltEnvironment.spaceStatesVolume)) return true;
    const min: IAutoMovieVector3 = props.bounds.min;
    const max: IAutoMovieVector3 = props.bounds.max;
    for (const x of [min.x, max.x])
      for (const y of [min.y, max.y])
        for (const z of [min.z, max.z])
          if (
            !subtree.some((space: IAutoMovieBuiltSpace): boolean =>
              AutoMovieEngineBuiltEnvironment.spaceContainsPoint(space, { x, y, z }),
            )
          )
            return false;
    return true;
  }

  /**
   * The face one `on-support` relation resolves to, or `null` when the record
   * states none.
   *
   * A `surface` target resolves to the cited built environment's support patch:
   * its own footprint, holes included, and its own height rule. A
   * `prop-affordance` target resolves to the host prop's `stack-top` extent
   * carried through the affordance frame and the host's full staged transform
   * ({@link setPieceMatrix}), hulled into one convex ring, with a plane height
   * rule through the transformed top.
   *
   * Nothing is guessed. A citation that does not resolve, a host that is not
   * staged, a contact of a kind that carries no face (`handle`, `socket`,
   * `hook`), a `stack-top` without an extent, a patch whose region encloses no
   * area, and a top staged edge-on to the ground each answer `null`, because a
   * face nobody can measure is not a face a prop can be proven off. The edge-on
   * top's height over the ground plan is not a function, so there is no rule to
   * read it by, and inventing one would refuse or excuse a prop for a number
   * the author never wrote.
   *
   * Lookups take the first record of a given id, exactly as
   * {@link propAnchorFrame} does and for the same reason: contradicting ids are
   * {@link validatePropPlacements}'s own refusal, by name.
   *
   * @param props The relation target and the records it may cite.
   * @returns The face in world metres, or null for the stated
   *   unresolved/degenerate cases. Finite authored transforms alone do not
   *   ensure finite derived plane coefficients.
   */
  export function propSupportFace(
    props: IAutoMoviePropSupportFace.IProps,
  ): IAutoMoviePropSupportFace | null {
    const target:
      | IAutoMoviePropRelationTargetSurface
      | IAutoMoviePropRelationTargetPropAffordance = props.target;
    if (target.kind === "surface") {
      const environment: IAutoMovieBuiltEnvironment | undefined =
        props.environments.find(
          (candidate: IAutoMovieBuiltEnvironment): boolean =>
            candidate.id === target.environment,
        );
      const entry: IAutoMovieBuiltEnvironment["surfaces"][number] | undefined =
        environment?.surfaces.find(
          (candidate: IAutoMovieBuiltEnvironment["surfaces"][number]): boolean =>
            candidate.surface.id === target.surface,
        );
      if (entry === undefined) return null;
      const polygon: IAutoMovieFootprint = AutoMovieEngineSpace.surfaceFootprint(entry.surface);
      if (AutoMovieEngineSpace.footprintConvexPieces(polygon).length === 0) return null;
      return { polygon, height: entry.surface };
    }
    const spec: IAutoMoviePropSpec | undefined = (props.props ?? []).find(
      (prop: IAutoMoviePropSpec): boolean => prop.node === target.prop,
    );
    const piece: IAutoMovieStageSetPiece | undefined = (props.set ?? []).find(
      (item: IAutoMovieStageSetPiece): boolean => item.node === target.prop,
    );
    const affordance: IAutoMovieAffordance | undefined =
      spec?.model.affordances?.find(
        (candidate: IAutoMovieAffordance): boolean =>
          candidate.id === target.affordance,
      );
    if (spec === undefined || piece === undefined || affordance === undefined)
      return null;
    if (affordance.kind !== "stack-top" || affordance.extent === null)
      return null;
    const matrix: number[] = AutoMovieEngineMatrix4.multiply(
      AutoMovieEngineStaging.setPieceMatrix(piece),
      AutoMovieEngineMatrix4.compose(
        affordance.frame.translation,
        affordance.frame.rotation,
        affordance.frame.scale,
      ),
    );
    const height: IAutoMovieHeightSurface | null = facePlane(matrix);
    if (height === null) return null;
    return {
      polygon: {
        outer: AutoMovieEngineSpace.footprintRing(
          convexHull2D(
            affordance.extent.map(
              (corner: IAutoMovieVector3): IAutoMovieVector3 =>
                AutoMovieEngineMatrix4.transformPoint(matrix, {
                  x: corner.x,
                  y: 0,
                  z: corner.z,
                }),
            ),
          ),
        ),
        holes: [],
      },
      height,
    };
  }

  /**
   * How far a staged prop's underside stands above the face it rests on, in
   * metres: negative where it sinks into the support, zero where it touches it,
   * positive where it floats. `null` when no probe of the prop's footprint lies
   * over the face at all, which is the answer for a prop that does not stand
   * over its support rather than one standing at the wrong height on it.
   *
   * Contact is probed from both sides: at the footprint's four corners and its
   * centre where those land on the face, and at the face's own ring corners,
   * holes included, where those land under the footprint. One side alone would
   * be wrong in one direction each. A prop standing on a patch smaller than
   * itself covers none of its own probes with the patch, and a patch wider than
   * the prop is never reached at its corners, so a bench on a plinth and a
   * chair on a floor are the same question asked from whichever side can answer
   * it.
   *
   * The deepest probe answers, which is what lets a box resting along one edge
   * of a ramp still be resting on it while a box whose near corner has gone
   * through the ramp is not, and it is the same footprint sampling
   * {@link supportContactsFor} decides a scene's supports by. Relief between the
   * probes is not read: a support that rises and falls between them is answered
   * where they stand. Edge intersections are not added as probes, so a thin
   * overlap can be missed and even a planar support need not expose its deepest
   * overlapping point to this finite probe set.
   *
   * @param props The face and the prop's world box.
   * @returns The smallest underside rise over the probed points, or `null`.
   */
  export function propSupportGap(
    props: IAutoMoviePropSupportGap.IProps,
  ): number | null {
    const bounds: IAutoMoviePropBox = props.bounds;
    let gap: number | null = null;
    for (const probe of propSupportProbes(props.face, bounds)) {
      const rise: number =
        bounds.min.y - surfaceHeightAt(props.face.height, probe.x, probe.z);
      gap = gap === null ? rise : Math.min(gap, rise);
    }
    return gap;
  }

  /**
   * Reads an ordered edit mechanically and reports the film-grammar findings no
   * declared exception excepted, together with the declarations that excepted
   * nothing.
   *
   * Every shot is validated and canonicalized by `normalizeGrammarShot`, and
   * the read throws on the first malformed observation, on a duplicate shot id,
   * or on a threshold that is not positive. It then files, in this order, a
   * shot-size finding per shot whose measured size at either boundary differs
   * from its declared size; for each cut, an axis-crossing, an eyeline, a
   * jump-cut, a displacement re-establishing and a screen-direction finding,
   * then an entrant re-establishing finding when the displacement one was not
   * filed; and one advisory pacing finding for a non-empty edit. A finding is
   * excepted when its shot declares the style intent
   * `AutoMovieEngineGrammarStyleSuppression` maps to its code, and pacing is
   * excepted when any shot declares `rhythmic-pacing`.
   *
   * Shot order is editorial meaning and is kept. Subject order and action-axis
   * endpoint order are canonicalized, so they cannot change the result, and the
   * read uses no seed, clock, scene mutation or renderer.
   *
   * @param props The edited shots and the jump-cut and re-establish thresholds.
   * @returns The unexcepted findings in filing order and the unexercised
   *   claims.
   */
  export function readFilmGrammar(
    props: IAutoMovieGrammarInput,
  ): IAutoMovieGrammarReading {
    const minimumCutAngleDegrees: number =
      props.minimumCutAngleDegrees ?? DEFAULT_MINIMUM_CUT_ANGLE_DEGREES;
    const reestablishDistance: number =
      props.reestablishDistance ?? DEFAULT_REESTABLISH_DISTANCE;
    assertGrammarPositive(minimumCutAngleDegrees, "minimumCutAngleDegrees");
    assertGrammarPositive(reestablishDistance, "reestablishDistance");
    const shots: IAutoMovieNormalizedGrammarShot[] = props.shots.map(
      (
        shot: IAutoMovieGrammarInput["shots"][number],
      ): IAutoMovieNormalizedGrammarShot => normalizeGrammarShot(shot),
    );
    const shotById: Map<string, IAutoMovieNormalizedGrammarShot> = new Map();
    for (const shot of shots) {
      if (shotById.has(shot.id))
        throw new Error(`Film grammar shot id "${shot.id}" is duplicated.`);
      shotById.set(shot.id, shot);
    }
    const sizeOf: ShotSizeOf = memoizedShotSize();

    const diagnostics: IAutoMovieGrammarDiagnostic[] = [];
    for (const shot of shots) inspectShotSize(diagnostics, shot, sizeOf);
    for (let i: number = 1; i < shots.length; ++i)
      inspectGrammarCut(diagnostics, shots[i - 1]!, shots[i]!, sizeOf, {
        minimumCutAngleDegrees,
        reestablishDistance,
      });
    if (shots.length !== 0) {
      const sum: number = shots.reduce(
        (sum: number, shot: IAutoMovieNormalizedGrammarShot): number =>
          sum + shot.duration,
        0,
      );
      const average: number = sum / shots.length;
      diagnostics.push({
        code: "grammar-pacing",
        severity: "advisory",
        shot: shots[shots.length - 1]!.id,
        previousShot: null,
        fact: `edited durations are [${shots
          .map(
            (shot: IAutoMovieNormalizedGrammarShot): string =>
              `${roundToThousandths(shot.duration)}s`,
          )
          .join(", ")}], average shot length ${roundToThousandths(average)}s`,
        impact:
          "the duration series is the measurable basis for judging whether the cut rhythm serves the beat",
        recovery:
          "compare the duration series with the intended dramatic cadence, then trim, extend, or explicitly mark rhythmic-pacing",
      });
    }
    // Which declaration excepted which finding is decided exactly once, here,
    // while the decision is being made. Recomputing it downstream from the same
    // table is how a suppression and a report of that suppression come to
    // disagree about the same edit.
    const exercised: Set<string> = new Set();
    const reported: IAutoMovieGrammarDiagnostic[] = diagnostics.filter(
      (diagnostic: IAutoMovieGrammarDiagnostic): boolean => {
        if (diagnostic.code === "grammar-pacing") {
          // Pacing is the one film-wide finding, so any participating shot's
          // marker excepts it and every such marker is exercised by it.
          const marked: IAutoMovieNormalizedGrammarShot[] = shots.filter(
            (shot: IAutoMovieNormalizedGrammarShot): boolean =>
              shot.styleIntent.includes("rhythmic-pacing"),
          );
          for (const shot of marked)
            exercised.add(claimKey(shot.id, "rhythmic-pacing"));
          return marked.length === 0;
        }
        const shot: IAutoMovieNormalizedGrammarShot = shotById.get(
          diagnostic.shot,
        )!;
        const intent: AutoMovieGrammarStyleIntent | undefined =
          shot.styleIntent.find(
            (candidate: AutoMovieGrammarStyleIntent): boolean =>
              AutoMovieEngineGrammarStyleSuppression[candidate] ===
              diagnostic.code,
          );
        if (intent === undefined) return true;
        exercised.add(claimKey(shot.id, intent));
        return false;
      },
    );
    const claims: IAutoMovieGrammarStyleClaim[] = shots.flatMap(
      (shot: IAutoMovieNormalizedGrammarShot): IAutoMovieGrammarStyleClaim[] =>
        shot.styleIntent.map(
          (intent: AutoMovieGrammarStyleIntent): IAutoMovieGrammarStyleClaim => ({
            shot: shot.id,
            intent,
          }),
        ),
    );
    return {
      reported,
      unmatched: claims.filter(
        (claim: IAutoMovieGrammarStyleClaim): boolean =>
          exercised.has(claimKey(claim.shot, claim.intent)) === false,
      ),
    };
  }

  /**
   * Grade a shot contract against the compiled artifacts that claim to realize
   * it, measuring every outcome from the compiled scene, motions, camera and
   * event samples rather than from the contract's own prose.
   *
   * Opening states are graded at second 0 and closing states at
   * `durationSeconds`. Each event is graded at its source sample's time and
   * passes only when every declared subject resolves, its sample exists and is
   * finite inside its window, and its predicates pass; the sample list itself
   * must name every contract event exactly once. The camera is sampled at 0,
   * every review frame and `durationSeconds`, deduplicated and ascending, and a
   * sample passes only when every required subject resolves, its box intersects
   * the clipped view frustum of the cropped raster, and the box's depth range
   * satisfies the camera's depth-precision constraint. A formation participant
   * must materialize its designed count in contiguous chunks, and, once a
   * production is supplied, every promoted hero node exactly; an actor
   * participant must be a performed scene node; every builder-reported slot
   * collision fails.
   *
   * A reference that cannot be resolved, such as an absent node, rig, bone,
   * motion, landmark or formation, makes the predicate or camera subject that
   * named it fail; nothing is substituted for it. Contract clocks must already
   * be admitted. Camera resolution runs outside the per-subject catch, so an
   * invalid review time or malformed moving-camera sample can throw here.
   *
   * @param props The contract, the compiled artifacts, and the design context.
   * @returns The realization record, and one `contract-realization-failed`
   *   diagnostic per slot collision, failing state, mismatched sample list,
   *   failing event, camera sample, formation and actor, in that order; an
   *   empty list means the contract is realized.
   */
  export function realizeShotContract(
    props: IAutoMovieRealizeShotContractProps,
  ): IAutoMovieRealizeShotContract.IResult {
    const reader: IAutoMovieShotContractSubjectReader =
      createShotContractSubjectReader(props);
    const diagnostics: IAutoMovieDiagnostic[] = [];
    function fail(field: string, expectation: string): void {
      diagnostics.push({
        code: "contract-realization-failed",
        category: "error",
        phase: "compile",
        target: `shot:${props.contract.id}`,
        path: null,
        message: `${field} ${expectation}. Correct the actual scene, motion, camera, or source event sample; contract prose and echoed ids are not evidence.`,
      });
    }
    for (const node of props.collisions)
      fail(
        `formation slot "${node}"`,
        "collides with a coding-agent scene node; ordinary formation slots are builder-owned",
      );

    function gradeState(
      state: IAutoMovieShotContract["opening"][number],
      time: number,
      field: string,
      expectation: string,
    ): IStateOutcome {
      const predicates: IAutoMovieCompiledPredicateResult[] =
        state.predicates.map(
          (
            predicate: IAutoMovieShotPredicate,
          ): IAutoMovieCompiledPredicateResult =>
            evaluateShotPredicate(reader, predicate, time),
        );
      const passed: boolean = predicates.every(
        (predicate: IAutoMovieCompiledPredicateResult): boolean =>
          predicate.passed,
      );
      if (passed === false) fail(`${field} "${state.id}"`, expectation);
      return { id: state.id, predicates, passed };
    }
    const opening: IStateOutcome[] = props.contract.opening.map(
      (state: IAutoMovieShotContract["opening"][number]): IStateOutcome =>
        gradeState(
          state,
          0,
          "opening state",
          "must satisfy every typed predicate at time 0",
        ),
    );
    const closing: IStateOutcome[] = props.contract.closing.map(
      (state: IAutoMovieShotContract["closing"][number]): IStateOutcome =>
        gradeState(
          state,
          props.contract.durationSeconds,
          "closing state",
          `must satisfy every typed predicate at ${props.contract.durationSeconds}s`,
        ),
    );

    const samples: Map<string, IRealizeShotContractSamplesEntry> = new Map(
      props.compiled.eventSamples.map(
        (sample: {
          id: string;
          time: number;
        }): [string, { id: string; time: number }] => [sample.id, sample],
      ),
    );
    if (
      samples.size !== props.compiled.eventSamples.length ||
      samples.size !== props.contract.events.length
    )
      fail("eventSamples", "must name every authoritative event exactly once");
    const events: IAutoMovieCompiledContractRealization["events"] =
      props.contract.events.map(
        (
          event: IAutoMovieShotEventContract,
        ): IAutoMovieCompiledContractRealization["events"][number] => {
          const sample: IRealizeShotContractSample | undefined = samples.get(
            event.id,
          );
          const time: number = sample?.time ?? event.window.from;
          const predicates: IAutoMovieCompiledPredicateResult[] =
            event.predicates.map(
              (
                predicate: IAutoMovieShotPredicate,
              ): IAutoMovieCompiledPredicateResult =>
                evaluateShotPredicate(reader, predicate, time),
            );
          const passed: boolean =
            sample !== undefined &&
            event.subjects.every(
              (subject: string): boolean =>
                reader.node(subject) !== undefined ||
                reader.formation(subject) !== undefined,
            ) &&
            time >= event.window.from &&
            time <= event.window.to &&
            predicates.every(
              (predicate: IAutoMovieCompiledPredicateResult): boolean =>
                predicate.passed,
            );
          if (passed === false)
            fail(
              `event "${event.id}"`,
              `must resolve every declared subject and have one source sample inside ${event.window.from}..${event.window.to}s whose typed predicates all pass`,
            );
          return { id: event.id, time, predicates, passed };
        },
      );

    const cameraTimes: number[] = [
      ...new Set<number>([
        0,
        ...props.contract.reviewFrames.map(
          (frame: IAutoMovieShotContract["reviewFrames"][number]): number =>
            frame.time,
        ),
        props.contract.durationSeconds,
      ]),
    ].sort((left: number, right: number): number => left - right);
    const cameraInput: realizeShotCameraOutcome.IInput = {
      requiredSubjects: props.contract.camera.requiredSubjects,
      cameras: props.compiled.scene.cameras,
      camera: props.compiled.shot.camera,
      cameraMotion: props.compiled.shot.cameraMotion,
      frameFormat: props.production?.frameFormat ?? props.frameFormat,
    };
    const camera: ICameraOutcome[] = cameraTimes.map(
      (time: number): ICameraOutcome =>
        realizeShotCameraOutcome(cameraInput, reader, time),
    );
    for (const outcome of camera)
      if (outcome.passed === false)
        fail(
          `camera at ${outcome.time}s`,
          "must resolve every required subject bound intersecting the current camera frustum and satisfying its clipping range and declared depth precision",
        );

    const formations: IAutoMovieCompiledContractRealization["formations"] =
      props.contract.participants.flatMap(
        (
          participant: IAutoMovieShotParticipant,
        ): IAutoMovieCompiledContractRealization["formations"] => {
          if (participant.kind !== "formation") return [];
          const design: IAutoMovieFormationDesign | undefined =
            props.formations.get(participant.id);
          const formation: IAutoMovieCompiledFormation | undefined =
            reader.formation(participant.id);
          const passed: boolean =
            design !== undefined &&
            formation !== undefined &&
            compactFormationPasses(design, formation) &&
            // The source pass runs before the builder adds or corrects promoted
            // hero nodes, then the builder grades again with the production;
            // requiring heroes here would make that materialization unreachable
            // for every formation with an override.
            (props.production === null ||
              heroesMaterialized(reader, design, formation));
          if (passed === false)
            fail(
              `formation "${participant.id}"`,
              `must materialize one compact ${design?.count ?? 0}-slot runtime with matching anonymous/hero count and contiguous chunks${props.production === null ? "" : ", plus exact promoted hero nodes"}`,
            );
          return [
            {
              id: participant.id,
              count: formation?.count ?? 0,
              min: formation?.bounds.min ?? { x: 0, y: 0, z: 0 },
              max: formation?.bounds.max ?? { x: 0, y: 0, z: 0 },
              passed,
            },
          ];
        },
      );

    for (const participant of props.contract.participants)
      if (
        participant.kind === "actor" &&
        (reader.node(participant.id) === undefined ||
          reader.performance(participant.id) === undefined)
      )
        fail(
          `actor "${participant.id}"`,
          "must be a current performed scene node",
        );

    return {
      realization: {
        version: 1,
        shot: props.contract.id,
        opening,
        closing,
        events,
        camera,
        formations,
      },
      diagnostics,
    };
  }

  /**
   * Validate one delivery-gate crop and return a copy of it, or of the whole
   * gate when it is omitted.
   *
   * Edges are fractions of the uncropped raster with a top-left origin, so the
   * same window holds at every output resolution. A crop is accepted when every
   * edge is finite and within `[0, 1]`, `left < right` and `top < bottom`. The
   * result never aliases the caller's object, so render and review consumers
   * share values without sharing mutation.
   *
   * @param crop The authored window, or `undefined` for the whole gate.
   * @returns A fresh crop with the same four edges.
   * @throws {RangeError} When an edge is outside `[0, 1]`, or the window is
   *   empty or inverted on either axis.
   */
  export function resolveAutoMovieDeliveryCrop(
    crop: IAutoMovieDeliveryCrop | undefined,
  ): IAutoMovieDeliveryCrop {
    const resolved: IAutoMovieDeliveryCrop = crop ?? WHOLE_DELIVERY_CROP;
    if (
      [resolved.left, resolved.top, resolved.right, resolved.bottom].every(
        (edge: number): boolean => edge >= 0 && edge <= 1,
      ) === false ||
      resolved.left >= resolved.right ||
      resolved.top >= resolved.bottom
    )
      throw new RangeError(
        "Delivery crop edges must be normalized to [0, 1], and ordered left < right and top < bottom.",
      );
    return { ...resolved };
  }

  /**
   * Resolve the lens a directly rendered frame draws at one shot-local second:
   * the authored stop and the focused depth.
   *
   * The active intent is the one with the greatest `start` at or before the
   * second. It resolves `null`, a frame drawn sharp at every depth, when no
   * intent has started, when the active intent authored no `fNumber`, when it
   * names no lens subject, or when the focused depth is not in front of the
   * camera.
   *
   * The focused depth of a mark `P` is its distance along the camera's forward
   * axis, `(P − C) · forward`, in metres, measured from where the camera stands
   * at this second, so a dolly toward a fixed mark shortens it. Inside a pull
   * the depth eases from the first mark's `z0` to the second's `z1` as `z0 +
   * (z1 − z0) × s(u)`, with `u = (t − start) / (end − start)` and `s(u) = u²(3
   * − 2u)`, which starts and lands with zero rate as a focus puller's hand
   * does; before `start` the first mark holds and after `end` the second. Marks
   * are world points recorded when the shot was compiled, so a subject that
   * walks away from its mark goes soft: there is no follow focus.
   *
   * @param props The shot's intents, the second and the camera's placement.
   * @returns The stop and the focused depth, or null.
   */
  export function resolveAutoMovieLensAt(
    props: IAutoMovieResolveLensAt.IProps,
  ): IAutoMovieFilmOptics.ILens | null {
    let active: IAutoMovieCameraIntent | null = null;
    for (const intent of props.intents)
      if (
        intent.start <= props.seconds &&
        (active === null || intent.start > active.start)
      )
        active = intent;
    if (active === null || active.fNumber === undefined || active.focus === null)
      return null;

    const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      props.forward,
    );
    function depth(mark: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(mark, props.position),
        forward,
      );
    }
    const near: number = depth(active.focus);
    const pull: IAutoMovieCameraIntent["focusPull"] = active.focusPull;
    let focusDistance: number = near;
    if (pull !== undefined && props.seconds > pull.start) {
      const u: number = Math.min(
        1,
        (props.seconds - pull.start) / (pull.end - pull.start),
      );
      focusDistance = near + (depth(pull.to) - near) * u * u * (3 - 2 * u);
    }
    return focusDistance > 0 ? { fNumber: active.fNumber, focusDistance } : null;
  }

  /**
   * The state a later beat resumes from: every scene actor at the exclusive end
   * of the compiled shot, `shot.duration` seconds in.
   *
   * Beyond where each actor stands and faces, the state is resumable: the gait
   * phase lets the next beat continue mid-stride, the root velocity lets it
   * keep momentum, the foot plants keep stance feet where they were (only when
   * `props.plants` carries the ground-IK output), and the mount binding keeps a
   * rider coupled without restating it. A prop the shot left in a hand or where
   * a throw landed ends at that baked transform, not at its staged spot.
   * `compileDefinedShot` returns it as the closing continuity, and
   * `validateFilmContinuity` compares it with the next beat's
   * {@link resolveBeatOpening}.
   *
   * Throws on duplicated motion ids, performance nodes, mounts or plant
   * entries, and on a motion reference `props.motions` does not supply.
   *
   * @param props The compiled shot, its staged scene and motions, and the mount
   *   and plant facts to carry.
   * @returns One end state per scene node, in scene order.
   */
  export function resolveBeatEnd(
    props: IAutoMovieResolveBeatProps,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshot(props, props.shot.duration);
  }

  /**
   * Every scene actor at the shot's opening instant, `t = 0`, before any of its
   * motion has played: where each stands, faces and is coupled as the beat
   * begins.
   *
   * It has the shape of {@link resolveBeatEnd}'s state, so the gait phase, root
   * velocity and foot plants are the resumable fields at the opening. The
   * continuity check compares it with the previous beat's end state to catch a
   * cut that does not resume where that beat left off, a character who drifts
   * or a prop that disappears. `compileDefinedShot` returns it as the opening
   * continuity, overlaying a supplied previous beat's gait phase, root
   * velocity, foot plants and mount per actor.
   *
   * Throws on duplicated motion ids, performance nodes, mounts or plant
   * entries, and on a motion reference `props.motions` does not supply.
   *
   * @param props The compiled shot, its staged scene and motions, and the mount
   *   and plant facts to carry.
   * @returns One opening state per scene node, in scene order.
   */
  export function resolveBeatOpening(
    props: IAutoMovieResolveBeatProps,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshot(props, 0);
  }

  /**
   * Every scene actor's resumable state at one shot-local instant, the one body
   * behind {@link resolveBeatOpening} (`instant = 0`) and {@link resolveBeatEnd}
   * (`instant = shot.duration`).
   *
   * Each node of `props.scene` yields one actor state, in scene order. A node
   * with a performance plays that performance's motion from its `startOffset`,
   * so its clip-local time is `max(0, instant - startOffset)`; any other node
   * plays its own `motion` at `instant`, or holds its staged pose when it has
   * none. The pose root is folded into the staged transform unless the shot's
   * object motions bake both a translation and a rotation for the node at that
   * time: a mounted rider, a grabbed prop, or a launched one then takes the
   * baked world transform and the baked trailing velocity instead, because the
   * shot left it in a hand or where it landed rather than at its staged spot.
   * Baked samples use the shot clock, but their velocity window begins no
   * earlier than the actor's performance start: a newly starting performance
   * has no trailing velocity history. Nodes without a performance use the
   * shot's zero boundary. The persistent mount binding and ground-IK plants are
   * carried through. Plant intervals are currently selected on the pose-local
   * clock; the production performer writes startOffset zero, where that clock
   * agrees with the shot. A supplied nonzero offset therefore shifts plant
   * selection without shifting baked object transforms.
   *
   * Throws when two motions share an id, two performances share a node, two
   * mounts or two plant entries name the same node, or a node or performance
   * names a motion that `props.motions` does not supply, because a snapshot
   * built from an ambiguous or missing input would hand the next beat a state
   * no shot produced.
   *
   * @param props The compiled shot, its staged scene and motions, and the mount
   *   and plant facts to carry.
   * @param instant Shot-local seconds to sample at.
   * @returns The beat id, the shot id, and one state per scene node.
   */
  export function resolveBeatSnapshot(
    props: IAutoMovieResolveBeatProps,
    instant: number,
  ): IAutoMovieBeatEndState {
    const motionById: Map<string, IResolveBeatSnapshotMotionByIdEntry> =
      new Map();
    props.motions.forEach((motion: IAutoMovieMotion, index: number): void => {
      const existing: IResolveBeatSnapshotExisting | undefined = motionById.get(
        motion.id,
      );
      if (existing !== undefined)
        throw new Error(
          `motion "${motion.id}" is duplicated at props.motions[${index}].id; first declared at props.motions[${existing.index}].id`,
        );
      motionById.set(motion.id, { motion, index });
    });
    const performanceByNode: Map<string, IPerformanceEntry> = new Map();
    props.shot.performances.forEach(
      (
        performance: IAutoMovieShot["performances"][number],
        index: number,
      ): void => {
        const existing: IPerformanceEntry | undefined = performanceByNode.get(
          performance.node,
        );
        if (existing !== undefined)
          throw new Error(
            `performance for node "${performance.node}" is duplicated at props.shot.performances[${index}].node; first declared at props.shot.performances[${existing.index}].node`,
          );
        performanceByNode.set(performance.node, { performance, index });
      },
    );
    const mountByNode: Map<string, IAutoMovieMountBinding> = new Map();
    (props.mounts ?? []).forEach(
      (mount: IAutoMovieStagedSet.IMount, index: number): void => {
        if (mountByNode.has(mount.node))
          throw new Error(
            `mount for node "${mount.node}" is duplicated at props.mounts[${index}].node`,
          );
        mountByNode.set(mount.node, mount.binding);
      },
    );
    const plantsByNode: Map<string, readonly IAutoMovieBeatEndFootPlant[]> =
      new Map();
    (props.plants ?? []).forEach(
      (
        entry: { node: string; plants: readonly IAutoMovieBeatEndFootPlant[] },
        index: number,
      ): void => {
        if (plantsByNode.has(entry.node))
          throw new Error(
            `plants for node "${entry.node}" are duplicated at props.plants[${index}].node`,
          );
        plantsByNode.set(entry.node, entry.plants);
      },
    );

    const channelsByTime: Map<
      number,
      Map<string, IAutoMovieSampledChannel>
    > = new Map();
    function channelsAt(
      time: number,
    ): ReadonlyMap<string, IAutoMovieSampledChannel> {
      let channels: Map<string, IAutoMovieSampledChannel> | undefined =
        channelsByTime.get(time);
      if (channels === undefined) {
        channels = AutoMovieEngineSequence.sampleClipSequence(props.shot.objectMotions, time);
        channelsByTime.set(time, channels);
      }
      return channels;
    }
    const context: IResolveBeatSnapshotResolveContext = {
      instant,
      channelsAt,
      bakedNodes: translatedNodes(props.shot.objectMotions),
      motionById,
      performanceByNode,
      mountByNode,
      plantsByNode,
    };
    return {
      beat: props.beat,
      shot: props.shot.id,
      actors: props.scene.nodes.map(
        (node: IAutoMovieSceneNode): IAutoMovieBeatEndActorState =>
          actorAt(context, node),
      ),
    };
  }

  /**
   * A camera's world placement at shot-local `time`: its staged base transform
   * when the shot has no camera move, else the move's `translation` and
   * `rotation` tracks for the camera node sampled at `time`.
   *
   * A move that lacks one of the two tracks takes that component from the base.
   * Sampling follows {@link sampleClip}: time is clamped to the clip, or wrapped
   * when it loops, and an invalid time or a duplicated track throws. A
   * component taken from the base is the base's own object, not a copy.
   *
   * @param base The staged camera node's translation and rotation.
   * @param cameraMotion The shot's camera clip, or `null` for a static camera.
   * @param cameraId Node id whose tracks are read from the clip.
   * @param time Shot-local seconds.
   * @returns The lens position in metres and its world rotation.
   */
  export function resolveCameraAt(
    base: IAutoMovieResolveCameraAt.IBase,
    cameraMotion: IAutoMovieShot["cameraMotion"],
    cameraId: string,
    time: number,
  ): IAutoMovieResolvedCamera {
    if (cameraMotion === null)
      return { position: base.translation, rotation: base.rotation };
    const sampled: Map<string, IAutoMovieSampledChannel> = AutoMovieEngineSequence.sampleClip(
      cameraMotion,
      time,
    );
    const position: number[] | undefined = sampled.get(
      AutoMovieEngineResolve.channelKey({ kind: "node", node: cameraId, path: "translation" }),
    )?.value;
    const rotation: number[] | undefined = sampled.get(
      AutoMovieEngineResolve.channelKey({ kind: "node", node: cameraId, path: "rotation" }),
    )?.value;
    return {
      position:
        position === undefined
          ? base.translation
          : { x: position[0]!, y: position[1]!, z: position[2]! },
      rotation:
        rotation === undefined
          ? base.rotation
          : {
              x: rotation[0]!,
              y: rotation[1]!,
              z: rotation[2]!,
              w: rotation[3]!,
            },
    };
  }

  /**
   * Resolve one output instant against an already-built
   * {@link sequenceTimeline}: the random-access resolver behind
   * {@link resolveSequencePlayback}.
   *
   * The live entry is the last one whose start is at or before `seconds`, the
   * incoming shot winning inside a transition overlap and the later of two
   * equal starts winning a full-length dissolve; {@link playbackCursor} applies
   * the same rule while sweeping forward, so both return the same sample.
   * Because a cut timeline's starts never decrease and each entry ends at or
   * after the next one starts, that entry is also the last whose span contains
   * the instant.
   *
   * Precondition: `seconds` lies within `[0, runtime)` and the timeline came
   * from a sequence that passed `cutSequence`. Outside that range the answer is
   * the first entry before `0` and the last entry from `runtime` on, which is
   * not a frame anyone draws, so {@link resolveSequencePlayback} range-checks
   * first.
   *
   * @param sequence The cut the timeline was built from.
   * @param timeline The cut laid onto the output clock.
   * @param seconds Output-clock seconds.
   * @returns The live shot and its local time, with the outgoing blend or
   *   `null`.
   */
  export function resolveFromTimeline(
    sequence: IAutoMovieSequence,
    timeline: IAutoMoviePlaybackTimeline,
    seconds: number,
  ): IAutoMoviePlaybackSample {
    const entries: readonly IAutoMoviePlaybackEntry[] = timeline.entries;
    return playbackSampleAt(
      sequence,
      entries,
      playbackEntryAt(entries, seconds),
      seconds,
    );
  }

  /**
   * Resolve a saved take's source occurrence against an already prepared,
   * admitted cut.
   *
   * Output seconds must be in `[0, runtime]`. `after` is the default. `before`
   * is valid at a hard cut or the sequence end; `after` at sequence end and
   * `before` at sequence start are refused. Outgoing selection skips
   * occurrences whose starts coincide with the boundary because they occupy no
   * output time before it. An overlap requires the explicit incoming or
   * outgoing entry. At a selected outgoing endpoint, use the source's exact
   * trim end if present, otherwise its numeric trim or shot end.
   */
  export function resolveMotionTakeAnchor(
    sequence: IAutoMovieSequence,
    prepared: IAutoMoviePreparePlaybackTimeline.IResult,
    selection: IResolveMotionTakeAnchorSelection,
  ): IAutoMovieMotionTakeAnchor {
    const seconds: number = selection.outputSeconds;
    const side: IAutoMovieMotionTakeAnchor["side"] = selection.side ?? "after";
    const { entries, runtime } = prepared.timeline;
    if (seconds < 0 || seconds > runtime)
      throw new Error(
        "take-time: outputSeconds must lie within the edited sequence",
      );
    if (side !== "before" && side !== "after")
      throw new Error('take-side: side must be "before" or "after"');

    const live: IAutoMoviePlaybackEntry = playbackEntryAt(entries, seconds);
    const transition: IAutoMovieSequenceEntry["transition"] =
      sequence.shots[live.entry]!.transition;
    const previous: IAutoMoviePlaybackEntry | undefined = entries[live.entry - 1];
    const atEnd: boolean = seconds === runtime;
    const hardCut: boolean =
      previous !== undefined && seconds === live.start && transition === null;
    const overlap: boolean =
      transition !== null && seconds - live.start < transition.duration;
    let chosen: IAutoMoviePlaybackEntry = live;
    if (side === "before") {
      if (seconds === 0 || (!atEnd && !hardCut))
        throw new Error(
          'take-side: "before" requires a hard cut or sequence end',
        );
      chosen = playbackEntryAt(entries, seconds, false);
    } else if (atEnd)
      throw new Error('take-side: use "before" at the sequence end');
    else if (overlap) {
      if (selection.entry === undefined)
        throw new Error(
          `take-overlap: choose source entry ${previous!.entry} or ${live.entry}`,
        );
      if (selection.entry === previous!.entry) chosen = previous!;
    }
    if (selection.entry !== undefined && selection.entry !== chosen.entry)
      throw new Error(
        `take-entry: entry ${selection.entry} does not own this instant`,
      );

    const source: IAutoMovieSequenceEntry = sequence.shots[chosen.entry]!;
    let sourceSeconds: number;
    if (side === "before") {
      const sourceEnd: number =
        source.exactSourceEnd ??
        chosen.offset +
          (source.trim?.duration ??
            prepared.shotById.get(chosen.shot)!.shot.duration);
      sourceSeconds =
        !atEnd && chosen.entry + 1 === live.entry
          ? (exactPlaybackHardCut(sequence, chosen, live, sourceEnd) ?? sourceEnd)
          : sourceEnd;
    } else
      sourceSeconds = playbackSampleAt(sequence, entries, chosen, seconds).time;
    return {
      sequence: sequence.id,
      entry: chosen.entry,
      shot: chosen.shot,
      outputSeconds: seconds,
      sourceSeconds,
      side,
    };
  }

  /**
   * Project one posed actor's joints to normalized 2D frame keypoints, the
   * OpenPose-style conditioning automovie can emit exactly because it knows
   * every bone's 3D position.
   *
   * Forward kinematics resolves the pose in rig space, the actor's staged node
   * transform lifts each joint into scene world with the renderer's TRS order,
   * and the live camera, sampled at `time`, projects it through an optional
   * delivery crop. `x` grows rightward and `y` downward from the frame's
   * top-left corner, both in `[0, 1]` inside the frame. A joint behind the
   * camera, outside the clip range or outside the frame is still projected,
   * never clamped, because a clamped point reads as a false edge keypoint, and
   * is flagged `inFrame: false`. A requested joint the rig does not have yields
   * no keypoint. The order follows joints. FK uses default engine joint axes
   * and rest frames; coincidence with a renderer requires those same
   * conventions, and these numerical outputs establish no observed rendered
   * pixels.
   *
   * @param props The pose, rig, staged placement, camera, instant and output
   *   options.
   * @returns One keypoint per requested joint the rig has.
   */
  export function resolvePoseKeypoints(
    props: IAutoMovieResolvePoseKeypoints.IProps,
  ): IAutoMoviePoseKeypoint[] {
    const joints: readonly AutoMovieHumanoidBone[] =
      props.joints ?? AutoMovieEngineDefaultKeypointBones;
    const rigByBone: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map(
      resolvePose(
        props.pose,
        props.skeleton,
        undefined,
        undefined,
        undefined,
        undefined,
        new Set(joints),
      ).map(
        (
          bone: IAutoMovieResolvedBone,
        ): [AutoMovieHumanoidBone, IAutoMovieVector3] => [
          bone.bone,
          bone.worldPosition,
        ],
      ),
    );
    const world: number[] = AutoMovieEngineMatrix4.compose(
      props.node.transform.translation,
      props.node.transform.rotation,
      props.node.transform.scale,
    );
    const lens: IAutoMovieResolvedCamera = resolveCameraAt(
      props.camera.transform,
      props.cameraMotion ?? null,
      props.camera.id,
      props.time ?? 0,
    );
    const halfY: number = Math.tan((props.camera.fovY * Math.PI) / 360);
    const aspect: number = props.aspect ?? DEFAULT_ASPECT;

    const keypoints: IAutoMoviePoseKeypoint[] = [];
    for (const bone of joints) {
      const rig: IAutoMovieVector3 | undefined = rigByBone.get(bone);
      if (rig === undefined) continue;
      const projected: IResolvePoseKeypointsProjected = projectToNdc(
        lens,
        AutoMovieEngineMatrix4.transformPoint(world, rig),
        halfY,
        aspect,
        props.crop,
      );
      keypoints.push({
        bone,
        x: (projected.ndcX + 1) / 2,
        y: (1 - projected.ndcY) / 2,
        inFrame:
          projected.depth >= props.camera.near &&
          projected.depth <= props.camera.far &&
          Math.abs(projected.ndcX) <= 1 &&
          Math.abs(projected.ndcY) <= 1,
      });
    }
    return keypoints;
  }

  /**
   * The exact frame rate a record carries beside its `fps` display scalar, in
   * lowest terms.
   *
   * When `frameRate` is present it is the identity, reduced by
   * {@link canonicalProductionFrameRate}, and `fps` must equal its quotient
   * exactly as a double; when it is absent, `fps` must be a positive safe
   * integer and reads as `fps/1`. A fractional rate therefore always travels as
   * an explicit numerator and denominator, because a decimal such as `29.97`
   * does not identify `30000/1001`.
   *
   * @param props Any record carrying `fps` and an optional exact `frameRate`,
   *   such as a film timeline, a frame format or a sound plan.
   * @returns The reduced numerator and denominator.
   * @throws {Error} When the exact rate has non-positive or non-safe-integer
   *   terms, when `fps` alone is not a positive safe integer, or when `fps`
   *   disagrees with the exact rate.
   */
  export function resolveProductionFrameRate(
    props: IAutoMovieResolveProductionFrameRate.IProps,
  ): IAutoMovieProductionFrameRate {
    const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
      props.frameRate ?? props.fps,
    );
    if (
      props.frameRate !== undefined &&
      props.fps !== rate.numerator / rate.denominator
    )
      throw new Error(
        `Production fps ${props.fps} does not equal its exact ${rate.numerator}/${rate.denominator} frame-rate identity.`,
      );
    return rate;
  }

  /**
   * The production's lights at one story-clock instant.
   *
   * A production source is an ordinary light addressed by an ordinary pointer
   * track, so it is resolved by {@link resolveShotLighting}, the code a shot's
   * `lightMotions` runs through: sampled, checked, accumulated per light and
   * applied the same way. A source no clip touches comes back by identity, and
   * a clip that addresses a missing light or a property its kind does not carry
   * throws, as it does for a shot. `inheritProductionLighting` calls it at the
   * story moment a pinned shot's instant maps to and merges the result into the
   * shot's staged lights.
   *
   * @param props The production lighting and the instant.
   * @returns One light per declared source, in declaration order.
   */
  export function resolveProductionLighting(
    props: IAutoMovieResolveProductionLighting.IProps,
  ): IAutoMovieLight[] {
    return AutoMovieEngineResolve.resolveShotLighting({
      lights: props.lighting.lights,
      clips: props.lighting.motions,
      seconds: props.storySeconds,
    });
  }

  /**
   * What is on screen at one output second: the live entry's shot at its local
   * time and, inside that entry's incoming transition, the previous entry's
   * tail as the `blend` with incoming weight `alpha = elapsed / transition`.
   *
   * Returns `null` for an instant outside `[0, runtime)`, `NaN` included, where
   * there is no frame to draw. It builds the timeline on every call, which
   * suits random single-instant access such as interactive scrubbing; a whole
   * film builds one timeline and drives {@link playbackCursor} or
   * {@link resolveFromTimeline} from it instead. Throws what
   * {@link sequenceTimeline} throws for an empty sequence, a first-entry
   * transition, a missing shot or a duplicated shot id.
   *
   * @param sequence The cut, already accepted by `cutSequence`.
   * @param shots Every shot the cut references.
   * @param seconds Output-clock seconds.
   * @returns The on-screen sample, or `null` outside the runtime.
   */
  export function resolveSequencePlayback(
    sequence: IAutoMovieSequence,
    shots: IAutoMovieShot[],
    seconds: number,
  ): IAutoMoviePlaybackSample | null {
    const timeline: IAutoMoviePlaybackTimeline = sequenceTimeline(
      sequence,
      shots,
    );
    if (seconds < 0 || seconds >= timeline.runtime) return null;
    return resolveFromTimeline(sequence, timeline, seconds);
  }

  /**
   * Engine-computed visual-read metrics for one compiled shot, filed as
   * advisory `tier: "visual"` review notes after any film-grammar findings
   * passed in. They never fail a gate; they give the review backlog measurable
   * facts about whether the action reads.
   *
   * Every metric reads a performer's world root: its performance's motion
   * sampled at `max(0, t - startOffset)` and folded through its staged node. A
   * performance whose node or motion is missing, or that plays no motion, is
   * skipped.
   *
   * - **Subject in frame**: sampled at `sampleRate` from 0 to the shot's end, a
   *   performer whose root leaves the live camera's frustum, behind the near
   *   plane, past the far plane, or outside the vertical field of view and the
   *   `aspect`-derived horizontal one, gets one note at the first such time.
   * - **Silhouette separation**: at the same times, two performers whose angular
   *   separation from the camera is smaller than the sum of their angular
   *   radii, `atan(silhouetteRadius / distance)` each, get one note at the
   *   first such time; a pair with either root nearer than the near plane at
   *   that time is left to the framing metric.
   * - **Contact connection**: a `hit` or `contact` event with a point and a
   *   target whose performer's root lies farther than `contactRadius` from the
   *   point at the event time gets one note.
   *
   * The first two metrics need a live camera with a finite field of view in
   * `(0, 180)` degrees and `far > near`; without one they are skipped. A root
   * is a point, so a subject whose body is in frame while its root is not is
   * reported; that approximation holds for all three metrics.
   *
   * @param props The shot, its scene and motions, the metric parameters, and
   *   the grammar findings to file first.
   * @returns The grammar notes followed by the visual-read notes.
   */
  export function reviewVisualRead(
    props: IAutoMovieReviewVisualRead.IProps,
  ): IAutoMovieReviewNote[] {
    const motionById: Map<string, IAutoMovieMotion> = new Map(
      props.motions.map(
        (motion: IAutoMovieMotion): [string, IAutoMovieMotion] => [
          motion.id,
          motion,
        ],
      ),
    );
    const nodeById: Map<string, IAutoMovieSceneNode> = new Map(
      props.scene.nodes.map(
        (node: IAutoMovieSceneNode): [string, IAutoMovieSceneNode] => [
          node.id,
          node,
        ],
      ),
    );
    function performerOf(
      performance: IAutoMovieShotPerformance,
    ): IPerformer | null {
      const node: IAutoMovieSceneNode | undefined = nodeById.get(
        performance.node,
      );
      const motion: IAutoMovieMotion | undefined =
        performance.motion === null
          ? undefined
          : motionById.get(performance.motion);
      return node === undefined || motion === undefined
        ? null
        : {
            name: performance.node,
            node,
            motion,
            offset: performance.startOffset,
          };
    }
    const notes: IAutoMovieReviewNote[] = grammarDiagnosticsToReviewNotes({
      beat: props.beat,
      diagnostics: props.grammarDiagnostics ?? [],
    });

    const camera: IAutoMovieCamera | undefined = props.scene.cameras.find(
      (candidate: IAutoMovieCamera): boolean =>
        candidate.id === props.shot.camera,
    );
    if (
      camera !== undefined &&
      camera.fovY > 0 &&
      camera.fovY < 180 &&
      camera.far > camera.near
    )
      notes.push(
        ...cameraNotes({
          beat: props.beat,
          shot: props.shot,
          camera,
          performers: props.shot.performances.flatMap(
            (performance: IAutoMovieShotPerformance): IPerformer[] => {
              const performer: IPerformer | null = performerOf(performance);
              return performer === null ? [] : [performer];
            },
          ),
          times: sampleTimes(
            props.shot.duration,
            props.sampleRate ?? DEFAULT_SAMPLE_RATE,
          ),
          aspect: props.aspect ?? DEFAULT_ASPECT,
          silhouetteRadius: props.silhouetteRadius ?? DEFAULT_SILHOUETTE_RADIUS,
        }),
      );

    const contactRadius: number = props.contactRadius ?? DEFAULT_CONTACT_RADIUS;
    const performanceByNode: Map<string, IAutoMovieShotPerformance> = new Map(
      props.shot.performances.map(
        (
          performance: IAutoMovieShotPerformance,
        ): [string, IAutoMovieShotPerformance] => [performance.node, performance],
      ),
    );
    for (const event of props.shot.events ?? []) {
      if (
        (event.kind !== "hit" && event.kind !== "contact") ||
        event.point === null ||
        event.target === null
      )
        continue;
      const performance: IAutoMovieShotPerformance | undefined =
        performanceByNode.get(event.target);
      const performer: IPerformer | null =
        performance === undefined ? null : performerOf(performance);
      if (performer === null) continue;
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          worldRootAt(performer, event.time),
          event.point,
        ),
      );
      if (distance > contactRadius)
        notes.push(missNote(props.beat, event, distance, contactRadius));
    }
    return notes;
  }

  /**
   * World root velocity of a node playing `clip` at clip-local `localTime`, in
   * metres per second, from a backward difference of the clip's root folded
   * through the node's staged placement.
   *
   * The window ends at `localTime` and spans {@link AutoMovieEngineVelocityDt}
   * where it can. A looping clip's root jumps back at the seam, so the window
   * never crosses it: within a cycle it is the trailing
   * `AutoMovieEngineVelocityDt`, in the cycle's first instants it shrinks to
   * `[0, phase]`, and exactly on the seam it measures the cycle's closing
   * stretch with the clip sampled unlooped, so reading `duration` does not wrap
   * to the cycle start. A one-shot clip sampled at or before its end uses the
   * same trailing window clamped at zero, and a sample after its end answers
   * zero because the pose is held. A window of zero length, such as a one-shot
   * at time zero, answers zero.
   *
   * `resolveBeatSnapshot` stores the result as an actor's `rootVelocity`, the
   * momentum the next beat continues.
   *
   * @param node Scene node whose staged transform the root is folded through.
   * @param clip Motion the node plays.
   * @param localTime Clip-local seconds the velocity is measured at.
   * @returns World velocity in metres per second.
   */
  export function rootVelocityOf(
    node: IAutoMovieSceneNode,
    clip: IAutoMovieMotion,
    localTime: number,
  ): IAutoMovieVector3 {
    if (clip.loop && clip.duration > 0) {
      const phase: number = positiveModulo(localTime, clip.duration);
      if (phase >= AutoMovieEngineVelocityDt)
        return velocityOver(node, clip, phase - AutoMovieEngineVelocityDt, phase);
      if (phase > 0) return velocityOver(node, clip, 0, phase);
      const unlooped: IAutoMovieMotion = { ...clip, loop: false };
      return velocityOver(
        node,
        unlooped,
        Math.max(0, clip.duration - AutoMovieEngineVelocityDt),
        clip.duration,
      );
    }
    if (localTime > clip.duration) return { x: 0, y: 0, z: 0 };
    const t1: number = Math.min(Math.max(localTime, 0), clip.duration);
    return velocityOver(node, clip, Math.max(0, t1 - AutoMovieEngineVelocityDt), t1);
  }

  /**
   * Read the material at an in-shot time from one admitted practical surface
   * track. The most recent key at or before the requested seconds takes
   * effect.
   */
  export function samplePracticalSurfaceTrackMaterial(
    track: IAutoMoviePracticalSurfaceTrack,
    seconds: number,
  ): string {
    let lower: number = 0;
    let upper: number = track.keys.length;
    while (lower < upper) {
      const middle: number = lower + Math.floor((upper - lower) / 2);
      if (track.keys[middle]!.time <= seconds) lower = middle + 1;
      else upper = middle;
    }
    return track.keys[lower - 1]!.material;
  }

  /**
   * Resolve one film-global frame to the shot frames that compose it, with
   * dissolve and fade weights.
   *
   * The active segment is the last one whose `[startFrame, endFrame)` contains
   * the frame; the canonical builder orders segment starts without gaps. Inside
   * an incoming dissolve of `d` frames, at offset `k` into the segment, the
   * outgoing segment's tail frame `sourceOutFrame - d + k` is layered at weight
   * `1 - k / d` under the incoming frame at `k / d`. Otherwise the one layer is
   * weighted by the smaller of an incoming fade's `k / d` and an outgoing
   * fade's `remaining / d`, where `remaining` counts this frame and the ones
   * after it in the segment. The timestamp is independently computed binary64
   * frame time at the reduced rational rate, not an exact rational value.
   *
   * The answer depends only on the timeline and the frame number, so a browser
   * seek, a render chunk and a full render resolve the same layers. Throws when
   * the frame is not a safe integer inside `[0, totalFrames)`, when no segment
   * contains it, when a dissolving segment has no predecessor, or when the
   * timeline's rate fields disagree.
   *
   * @param timeline The canonical film timeline.
   * @param globalFrame Film-global frame index.
   * @returns The frame index, its time in seconds, and its weighted layers.
   */
  export function sampleProductionRenderFrame(
    timeline: IAutoMovieFilmTimeline,
    globalFrame: number,
  ): IAutoMovieProductionRenderFrame {
    if (globalFrame < 0 || globalFrame >= timeline.totalFrames)
      throw new Error(
        `Film-global frame ${globalFrame} is outside 0..${timeline.totalFrames - 1}.`,
      );
    let low: number = 0;
    let high: number = timeline.segments.length;
    while (low < high) {
      const middle: number = Math.floor((low + high) / 2);
      if (timeline.segments[middle]!.startFrame <= globalFrame) low = middle + 1;
      else high = middle;
    }
    const index: number = low - 1;
    if (index < 0 || globalFrame >= timeline.segments[index]!.endFrame)
      throw new Error(
        `Film-global frame ${globalFrame} has no builder-owned video segment.`,
      );
    const current: IAutoMovieFilmTimelineSegment = timeline.segments[index]!;
    const offset: number = globalFrame - current.startFrame;
    const incoming: IAutoMovieProductionRenderLayer = {
      shot: current.shot,
      sourceFrame: current.sourceInFrame + offset,
      weight: 1,
    };
    if (
      current.transitionIn.kind === "dissolve" &&
      offset < current.transitionIn.durationFrames
    ) {
      const previous: IAutoMovieFilmTimelineSegment | undefined =
        timeline.segments[index - 1];
      if (previous === undefined)
        throw new Error(
          `Segment "${current.shot}" dissolves without an outgoing segment.`,
        );
      const alpha: number = offset / current.transitionIn.durationFrames;
      return frame(timeline, globalFrame, [
        {
          shot: previous.shot,
          sourceFrame:
            previous.sourceOutFrame -
            current.transitionIn.durationFrames +
            offset,
          weight: 1 - alpha,
        },
        { ...incoming, weight: alpha },
      ]);
    }
    const fadeIn: number =
      current.transitionIn.kind === "fade" &&
      offset < current.transitionIn.durationFrames
        ? offset / current.transitionIn.durationFrames
        : 1;
    const remaining: number = current.endFrame - globalFrame;
    const fadeOut: number =
      current.transitionOut.kind === "fade" &&
      remaining <= current.transitionOut.durationFrames
        ? remaining / current.transitionOut.durationFrames
        : 1;
    return frame(timeline, globalFrame, [
      { ...incoming, weight: Math.min(fadeIn, fadeOut) },
    ]);
  }

  /**
   * Index of the key in force at shot-local `seconds` on one admitted surface
   * graphic track: the last key whose time is at or before `seconds`, so a key
   * takes effect at its exact time and holds until the next key.
   *
   * The result depends on `seconds` alone, so a seek, a reverse seek and a
   * sequential run read the same key. Admission opens every track at zero, so a
   * key exists at every in-shot time; a time before zero throws a
   * `RangeError`.
   */
  export function sampleSurfaceGraphicKey(
    track: IAutoMovieSurfaceGraphicTrack,
    seconds: number,
  ): number {
    if (seconds < 0)
      throw new RangeError(
        `Surface graphic "${track.node}/${track.surface}" cannot be sampled at ${seconds} s`,
      );

    // Upper-bound search for the first key strictly after the sample.
    let lower: number = 0;
    let upper: number = track.keys.length;
    while (lower < upper) {
      const middle: number = lower + Math.floor((upper - lower) / 2);
      if (track.keys[middle]!.time <= seconds) lower = middle + 1;
      else upper = middle;
    }
    return lower - 1;
  }

  /**
   * The refinement chain above one screenplay node, nearest first and excluding
   * the node itself: `["scene-1", "act-1", "intent"]` for a beat under that
   * scene.
   *
   * Feedback located on a leaf walks this chain so a correction can target the
   * beat, the scene, the act or the intent; which level to fix is the agent's
   * call. The walker serves trees `validateScriptTree` has accepted, but throws
   * on an unknown `nodeId`, a parent reference that does not resolve, or a
   * parent cycle, naming the id at fault, because a chain that silently stopped
   * short would misdirect the correction round. When ids repeat, the last node
   * with an id is the one walked.
   *
   * @param tree Every node of the screenplay tree.
   * @param nodeId The node whose ancestors are wanted.
   * @returns Ancestor ids from the parent up to the root.
   */
  export function scriptAncestors(
    tree: readonly IAutoMovieScriptNode[],
    nodeId: string,
  ): string[] {
    const byId: Map<string, IAutoMovieScriptNode> = new Map(
      tree.map((node: IAutoMovieScriptNode): [string, IAutoMovieScriptNode] => [
        node.id,
        node,
      ]),
    );
    const start: IAutoMovieScriptNode | undefined = byId.get(nodeId);
    if (start === undefined)
      throw new Error(
        `scriptAncestors node "${nodeId}" is not in the screenplay tree`,
      );

    const chain: string[] = [];
    const visited: Set<string> = new Set([nodeId]);
    let parent: string | null = start.parent;
    while (parent !== null) {
      if (visited.has(parent))
        throw new Error(
          `scriptAncestors parent chain of "${nodeId}" is cyclic at "${parent}"`,
        );
      const node: IAutoMovieScriptNode | undefined = byId.get(parent);
      if (node === undefined)
        throw new Error(
          `scriptAncestors parent "${parent}" is not in the screenplay tree`,
        );
      visited.add(parent);
      chain.push(parent);
      parent = node.parent;
    }
    return chain;
  }

  /**
   * Place every shot interaction event onto the sequence output clock, once per
   * play.
   *
   * An entry emits the events inside its trimmed source range `[from, to)`,
   * each at `start + (time - offset) / rate`; events outside every trim are
   * omitted. The source end uses the exact symbolic trim boundary when present.
   * An event at that boundary uses the played output end. The range is
   * half-open so an event exactly on a contiguous trim seam is emitted once, by
   * the entry that starts there. It closes at `to` in two cases: when the trim
   * ends at the shot's own end, so a shot-final event is never lost, and when
   * no other entry of the same shot both starts at that shot-local instant and
   * starts at this entry's global end, so cutting away exactly on a hit keeps
   * the hit. A replay of the same source span elsewhere on the output clock,
   * such as a flashback, does not take the seam event from the cut, because
   * only a globally contiguous entry shows the same on-screen instant.
   *
   * Each entry that shows an instant emits that instant's events at its own
   * global time, so an event replayed by a flashback lands once per play. The
   * events are ordered by global time, then entry index, then event id by
   * UTF-16 code units. Each keeps its shot-local `time` and adds `shotTime`,
   * `entry`, `shot` and `globalTime`. Throws what {@link sequenceTimeline}
   * throws.
   *
   * @param sequence The cut, already accepted by `cutSequence`.
   * @param shots Every shot the cut references.
   * @returns Every emitted play of every event, in output order.
   *
   *   Symbolic trims and retimed plays use exact event membership. On an adjacent
   *   same-shot hard cut involving either, both plays use exact adjoining
   *   edges. When the edges meet, the incoming source start owns the seam.
   *   Numeric duration reconstruction can disagree with that start by binary64
   *   roundoff. Outside a shared seam the numeric source end is the binary64
   *   sum of the start and duration. Select an end event explicitly to keep an
   *   independently authored time. If the numeric sum rounds back to the start,
   *   an event at that instant is still an opening event. Other numeric edges
   *   retain the existing tolerance.
   */
  export function sequenceEventTimeline(
    sequence: IAutoMovieSequence,
    shots: IAutoMovieShot[],
  ): IAutoMoviePlaybackEvent[] {
    const { timeline, shotById }: IAutoMoviePreparePlaybackTimeline.IResult =
      preparePlaybackTimeline(sequence, shots);
    const entriesByShot: Map<string, IAutoMoviePlaybackEntry[]> = new Map();
    for (const entry of timeline.entries) {
      const list: IAutoMoviePlaybackEntry[] = entriesByShot.get(entry.shot) ?? [];
      list.push(entry);
      entriesByShot.set(entry.shot, list);
    }

    const events: IAutoMoviePlaybackEvent[] = [];
    for (const entry of timeline.entries) {
      const shot: IAutoMovieShot = shotById.get(entry.shot)!.shot;
      const from: number = entry.offset;
      const exact: boolean = precise(entry);
      const previous: IAutoMoviePlaybackEntry | undefined =
        timeline.entries[entry.entry - 1];
      const next: IAutoMoviePlaybackEntry | undefined =
        timeline.entries[entry.entry + 1];
      const exactCutIn: boolean =
        previous !== undefined && preciseHardCut(previous, entry);
      const preciseNext: IAutoMoviePlaybackEntry | undefined =
        next !== undefined && preciseHardCut(entry, next) ? next : undefined;
      const sourceEndpoint: number = sourceEnd(entry, shot.duration);
      const outgoingSeam: number | undefined =
        preciseNext === undefined
          ? undefined
          : exactPlaybackHardCut(sequence, entry, preciseNext, sourceEndpoint);
      const to: number = outgoingSeam ?? sourceEndpoint;
      const fromEpsilon: number = exact || exactCutIn ? 0 : TIME_EPSILON;
      const exactEnd: boolean = exact || preciseNext !== undefined;
      const toEpsilon: number = exactEnd ? 0 : TIME_EPSILON;
      const globalEnd: number = entry.start + entry.played;
      const atShotEnd: boolean =
        outgoingSeam === undefined && Math.abs(to - shot.duration) <= toEpsilon;
      // An event exactly on this entry's trim end belongs to the entry that
      // starts there only when that entry also starts at this entry's global
      // end, sharing the on-screen instant; otherwise this entry keeps it.
      function ownedElsewhere(time: number): boolean {
        return entriesByShot
          .get(entry.shot)!
          .some((other: IAutoMoviePlaybackEntry): boolean => {
            if (other.entry === entry.entry) return false;
            return exactEnd || precise(other)
              ? other.offset === time && other.start === globalEnd
              : Math.abs(other.offset - time) <= toEpsilon &&
                  Math.abs(other.start - globalEnd) <= TIME_EPSILON;
          });
      }
      for (const event of shot.events ?? []) {
        if (event.time < from - fromEpsilon) continue;
        if (exactEnd && event.time === from) {
          events.push(placed(event, entry, entry.start));
          continue;
        }
        if (
          atShotEnd
            ? event.time > to + toEpsilon
            : Math.abs(event.time - to) <= toEpsilon
              ? outgoingSeam !== undefined || ownedElsewhere(event.time)
              : event.time >= to - toEpsilon
        )
          continue;
        const globalTime: number =
          exactEnd && event.time === to
            ? globalEnd
            : entry.start + (event.time - from) / (entry.playbackRate ?? 1);
        events.push(
          placed(
            event,
            entry,
            exactEnd ? Math.min(globalTime, globalEnd) : globalTime,
          ),
        );
      }
    }
    return events.sort(
      (a: IAutoMoviePlaybackEvent, b: IAutoMoviePlaybackEvent): number =>
        a.globalTime - b.globalTime ||
        a.entry - b.entry ||
        AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );

    /*
     * Rates and symbolic anchors introduced strict source membership.
     */
    function precise(entry: IAutoMoviePlaybackEntry): boolean {
      return (
        entry.playbackRate !== undefined ||
        sequence.shots[entry.entry]!.exactSourceEnd !== undefined
      );
    }

    /*
     * A symbolic end or the end represented by the ordinary numeric span.
     */
    function sourceEnd(entry: IAutoMoviePlaybackEntry, duration: number): number {
      const source: IAutoMovieSequenceEntry = sequence.shots[entry.entry]!;
      return (
        source.exactSourceEnd ??
        entry.offset + (source.trim?.duration ?? duration)
      );
    }

    /*
     * A precise play makes both adjoining edges of a same-shot hard cut exact.
     */
    function preciseHardCut(
      outgoing: IAutoMoviePlaybackEntry,
      incoming: IAutoMoviePlaybackEntry,
    ): boolean {
      return (
        outgoing.shot === incoming.shot &&
        sequence.shots[incoming.entry]!.transition === null &&
        (precise(outgoing) || precise(incoming))
      );
    }
  }

  /**
   * Lay the cut onto the output clock, the playback mirror of `cutSequence`'s
   * runtime arithmetic: each entry occupies its retained source duration
   * divided by its playback rate, and a transition pulls its entry forward to
   * overlap the previous entry's tail by the transition's duration.
   *
   * Precondition: the sequence passed `cutSequence`, so every trim fits its
   * shot and every transition fits both adjacent output spans. The structural
   * faults this layout cannot proceed past still throw, naming the offending
   * position: an empty sequence, a transition on the first entry, a sequence
   * entry whose shot is not supplied, two supplied shots sharing an id, and a
   * nondefault playback rate that cannot produce a representable output span.
   *
   * @param sequence The cut, already accepted by `cutSequence`.
   * @param shots Every shot the cut references; extra shots are allowed.
   * @returns One placement per sequence entry and the total runtime in seconds.
   */
  export function sequenceTimeline(
    sequence: IAutoMovieSequence,
    shots: IAutoMovieShot[],
  ): IAutoMoviePlaybackTimeline {
    return preparePlaybackTimeline(sequence, shots).timeline;
  }

  /**
   * Every bone's rest-pose frame in model space, composed down the parent
   * chain.
   *
   * A bone's frame is its parent's frame composed with its own rest translation
   * and rotation: `translation = parent.translation + parent.rotation ·
   * rest.translation` and `rotation = parent.rotation ∘ rest.rotation`. Rigs
   * keep unit scale, which Engine FK and the viewer both assume, so translation
   * and rotation are the whole transform. Units are the rig's metres.
   *
   * Throws when a bone name is duplicated, a parent is not declared, or the
   * parent links form a cycle, because a rest frame measured from a malformed
   * rig would silently misplace whatever is measured against it.
   */
  export function skeletonRestFrames(
    skeleton: IAutoMovieSkeleton,
  ): ReadonlyMap<
    AutoMovieHumanoidBone,
    Pick<IAutoMovieTransform, "translation" | "rotation">
  > {
    const byName: Map<AutoMovieHumanoidBone, ISkeletonRestFramesByNameEntry> =
      new Map();
    skeleton.bones.forEach((bone: IAutoMovieBone, index: number): void => {
      const existing: ISkeletonRestFramesExisting | undefined = byName.get(
        bone.bone,
      );
      if (existing !== undefined)
        throw new Error(
          `skeleton "${skeleton.id}" bone "${bone.bone}" is duplicated at bones[${index}].bone; first declared at bones[${existing.index}].bone`,
        );
      byName.set(bone.bone, { bone, index });
    });
    const frames: Map<
      AutoMovieHumanoidBone,
      Pick<IAutoMovieTransform, "translation" | "rotation">
    > = new Map();
    const resolving: Set<AutoMovieHumanoidBone> = new Set();
    function resolve(
      name: AutoMovieHumanoidBone,
    ): Pick<IAutoMovieTransform, "translation" | "rotation"> {
      const cached:
        | Pick<IAutoMovieTransform, "translation" | "rotation">
        | undefined = frames.get(name);
      if (cached !== undefined) return cached;
      if (resolving.has(name))
        throw new Error(
          `skeleton "${skeleton.id}" bone parent cycle includes "${name}"`,
        );
      const entry: ISkeletonRestFramesEntry | undefined = byName.get(name);
      if (entry === undefined)
        throw new Error(
          `skeleton "${skeleton.id}" bone "${name}" was not provided`,
        );
      resolving.add(name);
      const bone: IAutoMovieBone = entry.bone;
      let frame: Pick<IAutoMovieTransform, "translation" | "rotation">;
      if (bone.parent === null)
        frame = {
          translation: bone.rest.translation,
          rotation: bone.rest.rotation,
        };
      else {
        const parent: Pick<IAutoMovieTransform, "translation" | "rotation"> =
          resolve(bone.parent);
        frame = {
          translation: AutoMovieEngineVector3.add(
            parent.translation,
            AutoMovieEngineQuaternion.rotateVector(
              parent.rotation,
              bone.rest.translation,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            parent.rotation,
            bone.rest.rotation,
          ),
        };
      }
      resolving.delete(name);
      frames.set(name, frame);
      return frame;
    }
    for (const bone of skeleton.bones) resolve(bone.bone);
    return frames;
  }

  /**
   * The smallest box containing every given box, or null when none were given.
   *
   * The corners are folded one box at a time rather than spread into
   * `Math.min`, so a union over hundreds of thousands of part boxes, such as a
   * building's contents, returns a box instead of throwing a `RangeError` for
   * too many call arguments. A `NaN` corner propagates into the result. The
   * returned box is new; the input boxes are not modified.
   */
  export function unionSubjectBoxes(
    boxes: readonly IAutoMovieSubjectBox[],
  ): IAutoMovieSubjectBox | null {
    if (boxes.length === 0) return null;
    const union: IAutoMovieSubjectBox = {
      min: { ...boxes[0]!.min },
      max: { ...boxes[0]!.max },
    };
    for (const box of boxes) {
      union.min.x = Math.min(union.min.x, box.min.x);
      union.min.y = Math.min(union.min.y, box.min.y);
      union.min.z = Math.min(union.min.z, box.min.z);
      union.max.x = Math.max(union.max.x, box.max.x);
      union.max.y = Math.max(union.max.y, box.max.y);
      union.max.z = Math.max(union.max.z, box.max.z);
    }
    return union;
  }

  /**
   * Refuse a camera framing or move the framing grammar cannot compile, and say
   * which of the two are usable.
   *
   * The values are `unknown` because a `frame` action and a blocking coverage
   * intent reach `performShot` in-process without the transport's structural
   * gate. Each unknown value is one `type` violation at `<path>.framing` or
   * `<path>.move` listing the accepted values, the members of
   * {@link AutoMovieEngineCameraFramings} and {@link AutoMovieEngineCameraMoves}
   * in declaration order.
   *
   * A refused value whose string conversion throws is described as `an
   * uninspectable value`; its original reference remains in the finding and the
   * other vocabulary is still checked.
   *
   * @param out Collector the violations are pushed into.
   * @param path Violation path of the action or intent.
   * @param framing The framing as authored.
   * @param move The move as authored.
   * @returns Whether the framing and the move are each one the grammar accepts.
   */
  export function validatePerformShotFraming(
    out: IAutoMovieViolationAppendSink,
    path: string,
    framing: unknown,
    move: unknown,
  ): IAutoMovieValidatePerformShotFraming.IResult {
    const framed: boolean = AutoMovieEngineCameraFramings.has(
      framing as IAutoMovieCameraAction["framing"],
    );
    if (!framed)
      out.push(
        "type",
        `${path}.framing`,
        `camera framing must be one of ${[...AutoMovieEngineCameraFramings].join(", ")}, but was "${describeInvalidValue(framing)}"`,
        framing,
      );
    const moved: boolean = AutoMovieEngineCameraMoves.has(
      move as IAutoMovieCameraAction["move"],
    );
    if (!moved)
      out.push(
        "type",
        `${path}.move`,
        `camera move must be one of ${[...AutoMovieEngineCameraMoves].join(", ")}, but was "${describeInvalidValue(move)}"`,
        move,
      );
    return { framed, moved };
  }

  /**
   * Gate one relation that cites another prop's declared contact point.
   *
   * The cited prop must differ from the citing one and be declared exactly
   * once, its model must declare the cited affordance, and that affordance must
   * have the kind the relation needs: `stack-top` to rest on (`on-support`),
   * `socket` to attach, `hook` to hang (`suspended`). The first failing rule is
   * reported under `<path>.target.prop` or `<path>.target.affordance` and the
   * rest are not judged, because each depends on the one before.
   *
   * @param props.relation The relation whose target is checked; its kind picks
   *   the affordance kind.
   * @param props.target The relation's prop-affordance target.
   * @param props.path Violation path of the relation.
   * @param props.node Node id of the citing prop.
   * @param props.matches Every registry prop declaring the cited node.
   * @param out Collector the violations are appended to.
   */
  export function validatePropAffordanceTarget(
    props: IAutoMovieValidatePropAffordanceTarget.IProps,
    out: IAutoMovieViolationAppendSink,
  ): void {
    const target: IAutoMoviePropRelationTargetPropAffordance = props.target;
    if (target.prop === props.node) {
      out.push(
        "type",
        `${props.path}.target.prop`,
        "a prop cannot rest on, plug into, or hang from itself",
        target.prop,
      );
      return;
    }
    if (props.matches.length !== 1) {
      out.push(
        "type",
        `${props.path}.target.prop`,
        props.matches.length === 0
          ? `prop "${target.prop}" does not resolve`
          : `prop "${target.prop}" is ambiguous`,
        target.prop,
      );
      return;
    }
    const affordance: IAutoMovieAffordance | undefined =
      props.matches[0]!.value.model.affordances?.find(
        (candidate: IAutoMovieAffordance): boolean =>
          candidate.id === target.affordance,
      );
    if (affordance === undefined) {
      out.push(
        "type",
        `${props.path}.target.affordance`,
        `affordance "${target.affordance}" does not resolve on prop "${target.prop}"`,
        target.affordance,
      );
      return;
    }
    const expected: AutoMovieAffordanceKind =
      props.relation.kind === "attached"
        ? "socket"
        : props.relation.kind === "suspended"
          ? "hook"
          : "stack-top";
    if (affordance.kind !== expected)
      out.push(
        "type",
        `${props.path}.target.affordance`,
        `relation "${props.relation.kind}" needs a "${expected}" affordance, but "${target.affordance}" is a "${affordance.kind}"`,
        affordance.kind,
      );
  }

  /**
   * Judge every volume the sound part of a prop registry claims: keep-out
   * clearances, pairwise occupancy, support contact, space containment, opening
   * fit and passage intrusion.
   *
   * "Sound" is deliberately narrow: a prop is measured only when it forged,
   * when its node is declared once, when exactly one staged piece places it,
   * and when any footprint it declares is a real volume. Measuring an
   * ambiguous, unforged or degenerate prop would report a second failure caused
   * by the first, and the author would correct the wrong line. Sound props
   * without a `placement` are still measured as occupants others must clear and
   * as hosts others rest on, but claim nothing themselves.
   *
   * Pairwise overlap is checked only when both staged props declare
   * `placement`, and is refused unless one declares contact through a prop
   * affordance. A prop is judged against the environment it occupies, or, when
   * it names no space, the one building all its building relations cite;
   * relations spanning two buildings name no single place and are not measured.
   * An opening is fitted through the rest-pose world box of the element filling
   * it, and a passage the prop fills is not reported as one it blocks.
   * Violations go to `out` in prop declaration order within each check.
   */
  export function validatePropPlacementGeometry(
    props: IAutoMovieValidatePropPlacementGeometry.IProps,
  ): void {
    const staged: IStagedProp[] = [];
    for (const entry of props.entries) {
      if (!entry.forged || !entry.unique || entry.piece === undefined) continue;
      const footprint: IAutoMoviePropBox | null =
        entry.prop.placement?.footprint ?? null;
      if (footprint !== null && !soundBox(footprint)) continue;
      staged.push({
        prop: entry.prop,
        index: entry.index,
        piece: entry.piece,
        located: entry.located,
        occupancy: propOccupancyBounds({ prop: entry.prop, piece: entry.piece }),
      });
    }
    validateClearances(staged, props.out);
    validateOverlaps(staged, props.out);
    validateSupports(staged, props.environments, props.out);
    const passageQueries: Map<
      IAutoMovieBuiltEnvironment,
      (bounds: IAutoMoviePropBox) => IAutoMoviePassageBlockage[]
    > = new Map();
    for (const entry of staged) {
      if (entry.prop.placement === undefined) continue;
      const environment: IAutoMovieBuiltEnvironment | null = judgedEnvironment(
        entry,
        entry.prop.placement.relations,
        props.environments,
      );
      if (environment !== null) {
        let blocked:
          | ((bounds: IAutoMoviePropBox) => IAutoMoviePassageBlockage[])
          | undefined = passageQueries.get(environment);
        if (blocked === undefined) {
          blocked = createPropPassageBlocker(environment);
          passageQueries.set(environment, blocked);
        }
        validateOccupancy(entry, environment, props.out, blocked);
      }
    }
  }

  /**
   * Validate a source-owned prop registry, its unique staged join, its typed
   * building relations, its support graph, the bearing of every prop on the
   * face it says holds it up, and every transformed volume it claims.
   *
   * Registry construction is deliberately a separate first pass. A lamp may
   * cite a table declared later without changing the result, while duplicate
   * prop, set-piece, or building-environment identities stay explicit rather
   * than being hidden by `Map`'s last-write-wins behavior. Each prop is forged
   * with `forgeProp`, whose violations are re-rooted at the prop's path, and
   * must be staged by exactly one set piece drawing its model.
   *
   * A relation must cite a target kind its relation kind accepts, a target that
   * resolves, and, for a prop affordance, a different, uniquely declared prop
   * whose affordance has the kind the relation needs: `stack-top` to rest on,
   * `socket` to attach, `hook` to hang. A prop occupies at most one space and
   * fills at most one opening, every building relation stays in the occupied
   * space's environment, a supporting prop stays there too, and contact
   * relations may not form a cycle. Footprints and clearances need finite,
   * positive extents and clearance ids are unique per prop.
   *
   * A prop omitting placement makes no relation, containment, overlap or
   * passage claim of its own, but its staged occupancy can obstruct another
   * prop's clearance and its model affordances can support another prop.
   * Geometry delegates to validatePropPlacementGeometry: a space subtree with
   * neither cells nor shells imposes no containment restriction, shell-only
   * spaces are measured, and model-less fills or ambiguous staging joins cannot
   * supply the corresponding bounds.
   *
   * Where a prop's appearance came from changes nothing here. A prop drawing an
   * external asset (`IAutoMoviePropSpec.modelRef`) forges like any other, so it
   * is contained, borne, cleared, and judged against passages through exactly
   * these rules, read off the deterministic proxy `propOccupancyBounds`
   * measures and the affordances its own spec declares.
   */
  export function validatePropPlacements(
    props: IAutoMovieValidatePropPlacements.IProps,
  ): IAutoMovieValidation {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const byNode: Props = indexBy(
      props.props,
      (prop: IAutoMoviePropSpec): string => prop.node,
    );
    const setByNode: ReadonlyMap<
      string,
      readonly IIndexed<IAutoMovieStageSetPiece>[]
    > = indexBy(
      props.set,
      (piece: IAutoMovieStageSetPiece): string => piece.node,
    );
    const environments: Environments = indexBy(
      props.builtEnvironments,
      (environment: IAutoMovieBuiltEnvironment): string => environment.id,
    );
    const unique: Map<string, IAutoMovieBuiltEnvironment> = new Map();
    for (const [id, matches] of environments)
      if (matches.length === 1) unique.set(id, matches[0]!.value);

    reportDuplicates(byNode, "$input.props", "node", "prop node", out);
    reportDuplicates(setByNode, "$input.set", "node", "staged set node", out);
    reportDuplicates(
      environments,
      "$input.builtEnvironments",
      "id",
      "built environment id",
      out,
    );

    const entries: GeometryEntry[] = props.props.map(
      (prop: IAutoMoviePropSpec, index: number): GeometryEntry => {
        const path: string = `$input.props[${index}]`;
        const forged: IAutoMovieForgedProp = forgeProp(prop);
        if (forged.success === false)
          for (const violation of forged.violations)
            out.items.push({
              ...violation,
              path: violation.path.replace("$input", path),
            });
        const pieces: readonly IIndexed<IAutoMovieStageSetPiece>[] =
          setByNode.get(prop.node) ?? [];
        if (pieces.length === 0)
          out.push(
            "type",
            `${path}.node`,
            `prop "${prop.node}" needs one staged set placement`,
            prop.node,
          );
        else if (pieces.length === 1 && pieces[0]!.value.model !== prop.model.id)
          out.push(
            "type",
            `$input.set[${pieces[0]!.index}].model`,
            `staged prop "${prop.node}" uses model "${pieces[0]!.value.model}" instead of "${prop.model.id}"`,
            pieces[0]!.value.model,
          );
        return {
          prop,
          index,
          piece: pieces.length === 1 ? pieces[0]!.value : undefined,
          forged: forged.success,
          // The prop indexed itself, so its own bucket always exists.
          unique: byNode.get(prop.node)!.length === 1,
          located: locatedEnvironment(prop, unique),
        };
      },
    );

    props.props.forEach((prop: IAutoMoviePropSpec, index: number): void => {
      if (prop.placement !== undefined)
        validatePlacement(
          { value: prop, index },
          environments,
          unique,
          byNode,
          out,
        );
    });
    validatePropSupportCycles(props.props, out);
    validatePropPlacementGeometry({ entries, environments: unique, out });
    return out.toValidation();
  }

  /**
   * Refuse a prop that transitively rests on, plugs into, or hangs from itself
   * through `prop-affordance` relations.
   *
   * Only props whose node is declared once take part, and a relation citing an
   * unresolved, ambiguous or self-same prop is skipped, because
   * `validatePropPlacements` already refuses those by name. Each encountered
   * DFS back edge is reported at its closing relation under
   * `$input.props[i].placement.relations[j].target.prop`, visiting props in
   * declaration order.
   *
   * @param props The prop registry in declaration order.
   * @param out Collector the violations are appended to.
   */
  export function validatePropSupportCycles(
    props: readonly IAutoMoviePropSpec[],
    out: IAutoMovieViolationAppendSink,
  ): void {
    const counts: Map<string, number> = new Map();
    for (const prop of props)
      counts.set(prop.node, (counts.get(prop.node) ?? 0) + 1);
    const byNode: Map<string, number> = new Map();
    props.forEach((prop: IAutoMoviePropSpec, index: number): void => {
      if (counts.get(prop.node) === 1) byNode.set(prop.node, index);
    });
    const visiting: Set<string> = new Set<string>();
    const visited: Set<string> = new Set<string>();
    function visit(index: number): void {
      const prop: IAutoMoviePropSpec = props[index]!;
      if (visited.has(prop.node)) return;
      visiting.add(prop.node);
      (prop.placement?.relations ?? []).forEach(
        (relation: IAutoMoviePropRelation, at: number): void => {
          const target: IAutoMoviePropRelationTarget = relation.target;
          if (target.kind !== "prop-affordance" || target.prop === prop.node)
            return;
          const next: number | undefined = byNode.get(target.prop);
          if (next === undefined) return;
          if (visiting.has(target.prop))
            out.push(
              "type",
              `$input.props[${index}].placement.relations[${at}].target.prop`,
              `prop contact relation forms a cycle through "${target.prop}"`,
              target.prop,
            );
          else visit(next);
        },
      );
      visiting.delete(prop.node);
      visited.add(prop.node);
    }
    for (const index of byNode.values()) visit(index);
  }

  /**
   * Check a shot runtime's D010 physics advice before `compileDefinedShot`
   * stages anything, returning every `contract-mismatch` diagnostic at once.
   *
   * Each id must be unique, and each decision must match its payload: pending
   * keeps `selected` and `rationale` null, `accepted` selects a response equal
   * to the proposal, `modified` selects a different one, `rejected` selects
   * none, and every decided item states a non-blank rationale. Responses are
   * compared by value with object keys sorted, so key insertion order never
   * decides between `accepted` and `modified`. An empty list means the advice
   * is valid; the advice itself is never applied here.
   */
  export function validateShotPhysicsAdvice(
    advice: readonly IAutoMovieShotPhysicsAdvice[],
  ): IAutoMovieAuthoringDiagnostic[] {
    const diagnostics: IAutoMovieAuthoringDiagnostic[] = [];
    const ids: Map<string, number> = new Map();
    advice.forEach((item: IAutoMovieShotPhysicsAdvice, index: number): void => {
      const path: string = `$runtime.advice[${index}]`;
      const first: number | undefined = ids.get(item.id);
      if (first !== undefined)
        diagnostics.push({
          code: "contract-mismatch",
          phase: "performance",
          path: `${path}.id`,
          fact: `Physics-advice id "${item.id}" duplicates $runtime.advice[${first}].id.`,
          impact:
            "The selected D010 decision cannot be audited against one stable proposal.",
          recovery: "Give every advice item one id that is unique in this shot.",
        });
      else ids.set(item.id, index);

      const rationaleValid: boolean =
        item.rationale !== null && item.rationale.trim().length !== 0;
      const proposalEqualsSelected: boolean =
        item.selected !== null &&
        JSON.stringify(canonicalAdviceValue(item.proposal)) ===
          JSON.stringify(canonicalAdviceValue(item.selected));
      const valid: boolean =
        item.decision === null
          ? item.selected === null && item.rationale === null
          : item.decision === "accepted"
            ? item.selected !== null && proposalEqualsSelected && rationaleValid
            : item.decision === "modified"
              ? item.selected !== null &&
                proposalEqualsSelected === false &&
                rationaleValid
              : item.selected === null && rationaleValid;
      if (valid === false)
        diagnostics.push({
          code: "contract-mismatch",
          phase: "performance",
          path,
          fact: `D010 advice "${item.id}" has decision ${JSON.stringify(item.decision)}, selected ${item.selected === null ? "null" : "response data"}, and rationale ${JSON.stringify(item.rationale)}.`,
          impact:
            "The artifact cannot distinguish an unchanged proposal, an authored replacement, and a rejected physical suggestion.",
          recovery:
            "Keep pending selected/rationale null; copy proposal into selected for accepted; provide a different selected response for modified; or keep selected null for rejected. Every decided item needs a non-blank rationale.",
        });
    });
    return diagnostics;
  }

  /**
   * Hold a built shot program to its registration before `compileDefinedShot`
   * stages it, returning every `build`-phase `contract-mismatch` diagnostic at
   * once; an empty list means the program may be staged.
   *
   * The staged scene id must equal the registered scene, and blocking and
   * performance must both carry the contract's beat and `durationSeconds`
   * exactly. Each actor program must name a distinct staged actor and a model,
   * with a finite speed above zero and a finite non-negative eye height; only
   * the first failing fact of an actor is reported. Event samples must cover
   * every contract event exactly once, each finite and inside its inclusive
   * window in shot-local seconds, and may name no undeclared event.
   */
  export function validateShotProgramContract<Context>(
    shot: IAutoMovieDefinedShot<Context>,
    program: IAutoMovieShotProgram,
  ): IAutoMovieAuthoringDiagnostic[] {
    const diagnostics: IAutoMovieAuthoringDiagnostic[] = [];
    function mismatch(
      path: string,
      actual: unknown,
      expected: unknown,
      correction: string,
    ): void {
      if (actual === expected) return;
      diagnostics.push({
        code: "contract-mismatch",
        phase: "build",
        path,
        fact: `${path} is ${JSON.stringify(actual)} but the registration requires ${JSON.stringify(expected)}.`,
        impact:
          "The source program would self-certify a different artifact than the registered contract.",
        recovery: correction,
      });
    }
    mismatch(
      "$program.stage.scene.id",
      program.stage.scene.id,
      shot.scene,
      "Make the staged scene id equal the scene declared by defineShot.",
    );
    mismatch(
      "$program.blocking.beat",
      program.blocking.beat,
      shot.contract.beat,
      "Make blocking.beat equal the registered contract beat.",
    );
    mismatch(
      "$program.performance.beat",
      program.performance.beat,
      shot.contract.beat,
      "Make performance.beat equal the registered contract beat.",
    );
    mismatch(
      "$program.blocking.duration",
      program.blocking.duration,
      shot.contract.durationSeconds,
      "Make blocking.duration equal the registered contract duration.",
    );
    mismatch(
      "$program.performance.duration",
      program.performance.duration,
      shot.contract.durationSeconds,
      "Make performance.duration equal the registered contract duration.",
    );

    const stagedActors: Set<string> = new Set(
      program.stage.actors.map(
        (actor: IAutoMovieStageActor): string => actor.node,
      ),
    );
    const actorFacts: Map<string, number> = new Map();
    program.actors.forEach(
      (actor: IAutoMovieShotActorProgram, index: number): void => {
        const path: string = `$program.actors[${index}]`;
        const first: number | undefined = actorFacts.get(actor.node);
        const invalid: string | null =
          first !== undefined
            ? `node "${actor.node}" duplicates $program.actors[${first}].node`
            : stagedActors.has(actor.node) === false
              ? `node "${actor.node}" is absent from stage.actors`
              : actor.speed <= 0
                ? `speed is ${JSON.stringify(actor.speed)} instead of above zero`
                : actor.eyeHeight < 0
                  ? `eyeHeight is ${JSON.stringify(actor.eyeHeight)} instead of non-negative`
                  : null;
        if (invalid === null) actorFacts.set(actor.node, index);
        else
          diagnostics.push({
            code: "contract-mismatch",
            phase: "build",
            path,
            fact: `${path} ${invalid}.`,
            impact:
              "The host cannot bind this thin actor program to one measured staged runtime.",
            recovery:
              "Use one staged actor node and one builder model id, then provide positive speed and non-negative eye height.",
          });
      },
    );

    const samples: Map<string, number> = new Map();
    program.eventSamples.forEach((sample: IEventSample, index: number): void => {
      if (samples.has(sample.id))
        diagnostics.push({
          code: "contract-mismatch",
          phase: "build",
          path: `$program.eventSamples[${index}].id`,
          fact: `Event sample "${sample.id}" is duplicated.`,
          impact:
            "A declared semantic event would have more than one claimed authority time.",
          recovery:
            "Return exactly one independently chosen sample for each registered event id.",
        });
      samples.set(sample.id, sample.time);
    });
    const declared: Set<string> = new Set();
    shot.contract.events.forEach((event: IAutoMovieShotEventContract): void => {
      declared.add(event.id);
      const time: number | undefined = samples.get(event.id);
      if (
        time === undefined ||
        time < event.window.from ||
        time > event.window.to
      )
        diagnostics.push({
          code: "contract-mismatch",
          phase: "build",
          path: "$program.eventSamples",
          fact:
            time === undefined
              ? `Event "${event.id}" has no sample.`
              : `Event "${event.id}" is sampled at ${time}s outside ${event.window.from}..${event.window.to}s.`,
          impact:
            "The engine cannot independently measure the event inside its authoritative window.",
          recovery: `Return one "${event.id}" sample inside its registered event window.`,
        });
    });
    for (const id of samples.keys())
      if (declared.has(id) === false)
        diagnostics.push({
          code: "contract-mismatch",
          phase: "build",
          path: "$program.eventSamples",
          fact: `Event sample "${id}" is not declared by the registered contract.`,
          impact:
            "Source output would invent an event instead of realizing an authoritative requirement.",
          recovery:
            "Remove the sample or add the intended measurable event to defineShot's contract.",
        });
    return diagnostics;
  }

  /**
   * Verify a saved version 1 take against independently reconstructed
   * production facts.
   *
   * Pass production identity, source, parent and freshly measured provenance
   * before rebuilding motion. When an admitted cut has been prepared, pass its
   * rederived anchor too. The ledger order is immaterial. A difference throws a
   * diagnostic identifying the changed field or ledger key.
   */
  export function verifyMotionTake(
    take: IAutoMovieMotionTake,
    current: IMotionTakeCurrent,
  ): void {
    equal("production", take.production, current.production);
    equal("take", take.take, current.take);
    equal("source.module", take.source.module, current.source.module);
    equal("source.export", take.source.export, current.source.export);
    equal("parent.path", take.parent?.path, current.parent?.path);
    equal("parent.sha256", take.parent?.sha256, current.parent?.sha256);

    ledger(
      "files",
      take.provenance.files,
      current.provenance.files,
      "path",
      "sha256",
    );
    ledger(
      "providers",
      take.provenance.providers,
      current.provenance.providers,
      "id",
      "version",
    );
    ledger(
      "seeds",
      take.provenance.seeds,
      current.provenance.seeds,
      "id",
      "value",
    );

    if (current.anchor !== undefined) {
      const fields: readonly (keyof IAutoMovieMotionTakeAnchor)[] = [
        "sequence",
        "entry",
        "shot",
        "outputSeconds",
        "sourceSeconds",
        "side",
      ];
      for (const field of fields)
        if (take.anchor[field] !== current.anchor[field])
          throw new Error(`take-anchor: anchor.${field} changed since save`);
    }
  }

  /** A take's contents rederived now, without its version and replay. */
  export interface IMotionTakeCurrent extends Omit<
    IAutoMovieMotionTake,
    "version" | "replay" | "anchor"
  > {
    /** The rederived anchor, when the take has one. */
    anchor?: IAutoMovieMotionTakeAnchor;
  }

  /**
   * Signed distance in metres from a section plane to a world point, `n̂·(p −
   * p0)`.
   *
   * Positive is the removed side, negative is the kept side, and exactly zero
   * is the plane itself, which is kept. A cut taken at a floor's own level puts
   * every vertex of that floor at exactly zero, so dropping them would delete
   * the surface the reviewer asked to stand on. `three.js` discards a fragment
   * only at a negative distance to its own plane, which the viewer builds from
   * the negated normal, so this number and the drawn pixel agree at the
   * boundary.
   *
   * Throws a `RangeError` when the plane's normal is zero, because such a plane
   * names no half-space. A non-finite query point is not refused and yields
   * `NaN`.
   */
  export function autoMovieSectionPlaneDistance(
    plane: IAutoMovieSectionPlane,
    point: IAutoMovieVector3,
  ): number {
    const length: number = Math.hypot(
      plane.normal.x,
      plane.normal.y,
      plane.normal.z,
    );
    if (length === 0)
      throw new RangeError("Section plane normal must be a non-zero vector.");

    return (
      (plane.normal.x * (point.x - plane.point.x) +
        plane.normal.y * (point.y - plane.point.y) +
        plane.normal.z * (point.z - plane.point.z)) /
      length
    );
  }

  /**
   * Whether every declared section plane keeps this world point.
   *
   * The planes intersect rather than union: a point survives only when no plane
   * removes it, and a point exactly on a plane is kept. That is what `three.js`
   * applies with `clipIntersection` false, which the viewer's
   * `applySectionPlanes` writes explicitly, so a point this reports as kept is
   * a point the renderer draws. A union would let a second plane restore what
   * the first cut away.
   *
   * An empty plane list keeps everything, which makes "no section" the absence
   * of a declaration rather than a separate mode. A degenerate plane throws the
   * `RangeError` of {@link sectionPlaneDistance} when it is reached; evaluation
   * stops at the first plane that removes the point.
   */
  export function autoMovieSectionPlanesKeepPoint(
    planes: readonly IAutoMovieSectionPlane[],
    point: IAutoMovieVector3,
  ): boolean {
    return planes.every(
      (plane: IAutoMovieSectionPlane): boolean =>
        autoMovieSectionPlaneDistance(plane, point) <= 0,
    );
  }

  /**
   * Check that no camera body or parent rig in a performed shot touches a
   * staged node, and return one clear report per envelope-bearing take.
   *
   * The hero take and every coverage take whose staged camera declares
   * `clearance` are inspected; the others are skipped, and a shot with none
   * returns `undefined` without reading `runtime`. Each such take is sampled at
   * {@link cameraClearanceSampleTimes}, and every staged node is an obstacle: a
   * node nothing animates is its rest box through its placement
   * ({@link nodeSubjectBox}), and an animated one is a box around its current
   * root holding {@link cameraClearanceDeformationRadius} scaled by its largest
   * absolute scale component, which stays valid under any rotation or pose.
   * {@link evaluateCameraClearance} then sweeps each interval.
   *
   * Every refusal is pushed to `out` with an author-facing path, and the result
   * is then `undefined`: a hero or coverage camera the scene does not stage, a
   * missing `runtime`, a sample rate that is not positive, a stale geometry
   * revision (one item per take, before any geometry is read), a morph-weight
   * track, a node whose model is absent, fails `validateModel`, draws nothing
   * or whose bound overflows, a motion the clock cannot bound, and every
   * contact the evaluator finds. Items already in `out` belong to the caller
   * and do not count as refusals here.
   */
  export function compileCameraClearanceReports(
    props: IAutoMovieCompileCameraClearanceReports.IProps,
  ): IAutoMovieCameraClearanceReport[] | undefined {
    const baseline: number = props.out.items.length;
    function refused(): boolean {
      return props.out.items.length > baseline;
    }
    const cameraIndex: Map<string, number> = new Map(
      props.scene.cameras.map(
        (camera: IAutoMovieCamera, index: number): [string, number] => [
          camera.id,
          index,
        ],
      ),
    );
    const takes: ITake[] = [];
    function addTake(
      id: string,
      path: string,
      motion: IAutoMovieShot["cameraMotion"],
      supplied?: IAutoMovieCamera,
    ): void {
      const index: number | undefined = cameraIndex.get(id);
      if (index === undefined) {
        props.out.push(
          "type",
          path,
          `camera "${id}" must be a camera the scene stages`,
          id,
        );
        return;
      }
      const camera: IAutoMovieCamera =
        supplied === undefined ? props.scene.cameras[index]! : supplied;
      if (camera.clearance !== undefined) takes.push({ camera, index, motion });
    }
    addTake(
      props.hero.camera.id,
      "$input.hero.camera.id",
      props.hero.motion,
      props.hero.camera,
    );
    props.coverage.forEach((take: IAutoMovieShotCoverage, index: number): void =>
      addTake(take.camera, `$input.coverage[${index}].camera`, take.cameraMotion),
    );
    if (refused() || takes.length === 0) return undefined;
    const runtime: IAutoMovieCameraClearanceRuntime | undefined = props.runtime;
    if (runtime === undefined) {
      props.out.push(
        "type",
        "$input.cameraClearance",
        "a camera with a physical clearance envelope requires builder-owned geometry revision and fixed-clock context",
        undefined,
      );
      return undefined;
    }
    // An unbounded sample rate would never finish sampling, so it stays refused.
    if (runtime.sampleRate <= 0 || runtime.sampleRate === Infinity) {
      props.out.push(
        "range",
        "$input.cameraClearance.sampleRate",
        "camera clearance sample rate must be greater than zero and bounded",
        runtime.sampleRate,
      );
      return undefined;
    }
    if (runtime.revision !== runtime.currentRevision) {
      for (const take of takes)
        props.out.push(
          "type",
          "$input.cameraClearance.currentRevision",
          `camera "${take.camera.id}" clearance read geometry revision "${runtime.revision}", but "${runtime.currentRevision}" is current; recompile against one current snapshot`,
          runtime.currentRevision,
        );
      return undefined;
    }

    props.objectMotions.forEach((clip: IAutoMovieClip, clipIndex: number): void =>
      clip.tracks.forEach((track: IAutoMovieTrack, trackIndex: number): void => {
        if (track.channel.kind === "node" && track.channel.path === "weights")
          props.out.push(
            "type",
            `$input.objectMotions[${clipIndex}].tracks[${trackIndex}].channel.path`,
            `camera clearance cannot conservatively bound morph weights in clip "${clip.id}" because the portable model carries no morph-target expansion envelope`,
            track.channel.path,
          );
      }),
    );
    if (refused()) return undefined;

    const measured: IMeasuredObstacle[] = measureObstacles(props);
    if (refused()) return undefined;

    let clockOf: (motion: IAutoMovieShot["cameraMotion"]) => number[];
    try {
      clockOf = cameraClearanceSampleTimes({
        duration: props.duration,
        sampleRate: runtime.sampleRate,
        motions: props.motions,
        objectMotions: props.objectMotions,
      });
    } catch (error) {
      for (const take of takes) refuseEvaluation(props.out, take, error);
      return undefined;
    }

    const states: Map<number, IObstacleState[]> = new Map();
    function obstaclesAt(time: number): IObstacleState[] {
      const cached: IObstacleState[] | undefined = states.get(time);
      if (cached !== undefined) return cached;
      const sampled: Map<string, IAutoMovieSampledChannel> = AutoMovieEngineSequence.sampleClipSequence(
        props.objectMotions,
        time,
      );
      const result: IObstacleState[] = measured.map(
        (obstacle: IMeasuredObstacle): IObstacleState => ({
          node: obstacle.node.id,
          bounds:
            obstacle.bounds ??
            movingBounds(
              obstacle,
              props.motions[obstacle.node.id],
              sampled,
              time,
            ),
        }),
      );
      states.set(time, result);
      return result;
    }

    const reports: IAutoMovieCameraClearanceReport[] = [];
    for (const take of takes) {
      let report: IAutoMovieCameraClearanceReport;
      try {
        report = evaluateCameraClearance({
          camera: take.camera.id,
          envelope: take.camera.clearance!,
          revision: runtime.revision,
          currentRevision: runtime.currentRevision,
          sampleRate: runtime.sampleRate,
          duration: props.duration,
          samples: clockOf(take.motion).map(
            (time: number): IEvaluation["samples"][number] => {
              const resolved: IAutoMovieResolvedCamera = resolveCameraAt(
                take.camera.transform,
                take.motion,
                take.camera.id,
                time,
              );
              return {
                time,
                camera: {
                  translation: resolved.position,
                  rotation: resolved.rotation,
                  scale: take.camera.transform.scale,
                },
                obstacles: obstaclesAt(time),
              };
            },
          ),
        });
      } catch (error) {
        refuseEvaluation(props.out, take, error);
        continue;
      }
      for (const finding of report.findings)
        props.out.push(
          "range",
          `$staged.scene.cameras[${take.index}].clearance.${finding.part === "body" ? "body" : "parentRig"}`,
          `camera "${take.camera.id}" ${finding.part} contacts obstacle "${finding.obstacle}" over the inclusive interval [${finding.start}, ${finding.end}]s; change the path, rig, or scene clearance`,
          finding,
        );
      if (report.status === "clear") reports.push(report);
    }
    return refused() ? undefined : reports;
  }

  /**
   * Sweep one camera take's body and optional parent-rig spheres over every
   * adjacent pair of samples and report each contact with each obstacle.
   *
   * For each interval, each sphere's centre travels the segment between its two
   * transformed positions, its radius grows by the camera's largest absolute
   * scale component and by the sagitta of the arc the centre sweeps under the
   * interval's shortest-path rotation, and that capsule is tested against each
   * obstacle's union of its two endpoint boxes. Touching counts as contact. A
   * single sample is tested as a stationary sphere. A revision mismatch returns
   * a `stale` report with no samples before any geometry is read.
   *
   * The capsule bound assumes linear camera translation, constant camera scale,
   * constant-speed slerp rotation and obstacles contained by their endpoint-box
   * union. The compiler refines keys and keeps staged camera scale, but the
   * sampler uses normalized lerp below about 3.6 degrees; its deviation is not
   * covered by the slerp sagitta. Direct callers must also supply the
   * constant-scale and endpoint-containment premises. Floating geometry remains
   * numerical, without pixel observation.
   *
   * Findings are ordered by interval, then body before parent rig, then
   * obstacle id in UTF-16 code-unit order, so every host reports the same
   * sequence.
   *
   * @param input - Complete current-revision camera and obstacle sample plan.
   * @returns The take's report: `clear` with no findings, `blocked` with each
   *   contact's part, obstacle and inclusive interval, or `stale`.
   * @throws Error when the sample rate or duration is invalid, when the samples
   *   omit a fixed-clock instant, leave `[0, duration]` or are not strictly
   *   increasing, or when a box is inverted, an obstacle id repeats within a
   *   sample, or the obstacle id set changes between samples.
   */
  export function evaluateCameraClearance(
    input: IAutoMovieCameraClearanceEvaluation,
  ): IAutoMovieCameraClearanceReport {
    // An unbounded rate or duration would never finish sampling, so it stays refused.
    if (input.sampleRate <= 0 || input.sampleRate === Infinity)
      throw new Error("$input.sampleRate must be greater than zero and bounded");
    if (input.duration < 0 || input.duration === Infinity)
      throw new Error("$input.duration must be non-negative and bounded");

    if (input.revision !== input.currentRevision)
      return {
        camera: input.camera,
        sampleRate: input.sampleRate,
        sampleTimes: [],
        intervals: 0,
        status: "stale",
        findings: [],
      };

    const fixedTimes: number[] = sampleTimes(input.duration, input.sampleRate);
    const suppliedTimes: number[] = input.samples.map(
      (sample: IAutoMovieCameraClearanceSample): number => sample.time,
    );
    const suppliedTimeSet: Set<number> = new Set(suppliedTimes);
    if (
      suppliedTimes.some(
        (time: number): boolean => time < 0 || time > input.duration,
      ) ||
      suppliedTimes.some(
        (time: number, index: number): boolean =>
          index > 0 && time <= suppliedTimes[index - 1]!,
      ) ||
      fixedTimes.some((time: number): boolean => !suppliedTimeSet.has(time))
    )
      throw new Error(
        "$input.samples must contain every endpoint-inclusive fixed-clock instant in strict time order; additional causal instants are allowed",
      );

    const obstacleMaps: Map<string, IAutoMovieEvaluateCameraClearanceBox>[] =
      input.samples.map(obstaclesByNode);
    for (let index: number = 1; index < obstacleMaps.length; index++) {
      const previous: Map<string, IAutoMovieEvaluateCameraClearanceBox> =
        obstacleMaps[index - 1]!;
      const current: Map<string, IAutoMovieEvaluateCameraClearanceBox> =
        obstacleMaps[index]!;
      if (
        previous.size !== current.size ||
        [...previous.keys()].some((node: string): boolean => !current.has(node))
      )
        throw new Error(
          `$input.samples[${index}].obstacles must preserve the current resolved identity set`,
        );
    }
    const nodes: string[] = [...obstacleMaps[0]!.keys()].sort(
      AutoMovieEngineText.compareCodeUnits,
    );
    const parts: Array<
      readonly [
        IAutoMovieCameraClearanceFinding["part"],
        IAutoMovieCameraClearanceSphere,
      ]
    > =
      input.envelope.parentRig === null
        ? [["body", input.envelope.body]]
        : [
            ["body", input.envelope.body],
            ["parent-rig", input.envelope.parentRig],
          ];

    const findings: IAutoMovieCameraClearanceFinding[] = [];
    for (
      let index: number = input.samples.length === 1 ? 0 : 1;
      index < input.samples.length;
      index++
    ) {
      const previous: number = Math.max(0, index - 1);
      const first: IAutoMovieCameraClearanceSample = input.samples[previous]!;
      const second: IAutoMovieCameraClearanceSample = input.samples[index]!;
      const scale: number = Math.max(
        Math.abs(first.camera.scale.x),
        Math.abs(first.camera.scale.y),
        Math.abs(first.camera.scale.z),
        Math.abs(second.camera.scale.x),
        Math.abs(second.camera.scale.y),
        Math.abs(second.camera.scale.z),
      );
      for (const [part, sphere] of parts) {
        const start: IAutoMovieVector3 = sphereCenter(
          first.camera,
          sphere.center,
        );
        const end: IAutoMovieVector3 = sphereCenter(second.camera, sphere.center);
        const radius: number =
          sphere.radius * scale +
          rotationArcMargin(first.camera, second.camera, sphere.center);
        for (const node of nodes) {
          const obstacle: IAutoMovieEvaluateCameraClearanceBox = unionBoxes(
            obstacleMaps[previous]!.get(node)!,
            obstacleMaps[index]!.get(node)!,
          );
          if (segmentIntersectsBox(start, end, inflateBox(obstacle, radius)))
            findings.push({
              part,
              obstacle: node,
              start: first.time,
              end: second.time,
            });
        }
      }
    }

    return {
      camera: input.camera,
      sampleRate: input.sampleRate,
      sampleTimes: suppliedTimes,
      intervals: Math.max(0, input.samples.length - 1),
      status: findings.length === 0 ? "clear" : "blocked",
      findings,
    };
  }

  /**
   * The STAGING consumer: fold the script's cast and the staging write's
   * placements into the {@link IAutoMovieScene} every later stage performs into,
   * or return every violation for the correction round.
   *
   * Referential integrity is the core check: every placement names a cast
   * member, every cast member is placed, ids are unique across actors, set
   * pieces, cameras and lights, a mount rides another placed actor, and a
   * camera's `lookAt` node is a placed actor, set piece or camera, the same
   * table the performance stage resolves positional targets against. Scalars
   * are range-checked where a later stage could not use them: finite positions
   * and turns, a unit set rotation not combined with `facingDeg`, a positive
   * finite set scale, a field of view in `(0, 180)` degrees, `0 < near < far`,
   * the camera's depth precision and clearance envelope, a non-negative light
   * intensity, each light's shape, and a finite derived camera look direction
   * that does not collapse to its own position. Geometry is converted, not
   * judged: whether 0.7 m is striking range is the reviewer's business.
   *
   * Conversions: an actor's `facingDeg`, about `+Y` with 0 facing `+Z`, becomes
   * its rotation; a set piece becomes a static node through
   * {@link setPieceTransform}; a camera's `lookAt` resolves to a point and the
   * level-horizon look basis aims its `-Z` there; a light lowers through
   * {@link lowerLightPlacement} to the scene light its `type` names.
   *
   * The optional `space`, the ground's walkable meaning, is accepted by
   * {@link validateSpace} with its paths re-rooted under `$input.space`, and is
   * composed as `space: null` when omitted, the scalar ground plane. An
   * authored `fog` lowers verbatim, while `fogVisibility` solves the density
   * from camera-axis depth and transmittance. {@link resolveStagedFog} admits
   * one form and leaves fog absent when neither is authored. A `medium` is
   * admitted by {@link resolveStagedMedium}, refused beside either fog form, and
   * lowered verbatim. The optional `environment` is checked by
   * {@link validateSceneEnvironment} against the staged lights and lowered
   * verbatim.
   *
   * @param script The screenplay whose cast staging must place.
   * @param staging The staging write.
   * @returns The composed scene with its persistent mounts and authored actor
   *   support scopes, or every violation.
   */
  export function stageScene(
    script: IAutoMovieScript,
    staging: IAutoMovieStage,
  ): IAutoMovieStagedSet {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const set: IAutoMovieStageSetPiece[] = staging.set ?? [];
    const claim: ReturnType<typeof prepareStageNodeClaim> =
      prepareStageNodeClaim(out);
    const cast: Map<string, IAutoMovieScript["cast"][number]> = admitStageCast(
      script.cast,
      staging.actors,
      claim,
      out,
    );
    // What a camera may aim at: an actor, a set piece, or another camera, the
    // table `performShot` resolves positional targets against. Cameras go in
    // first, the precedence `scenePlacements` uses, so an id illegally repeated
    // between a camera and an actor resolves to the actor in both tables. A
    // camera naming itself is refused by the zero-length look check below.
    const placedPoints: Map<string, IAutoMovieVector3> = new Map([
      ...staging.cameras.map(
        (camera: IAutoMovieStageCamera): [string, IAutoMovieVector3] => [
          camera.node,
          camera.position,
        ],
      ),
      ...staging.actors.map(
        (actor: IAutoMovieStageActor): [string, IAutoMovieVector3] => [
          actor.node,
          actor.position,
        ],
      ),
      ...set.map(
        (piece: IAutoMovieStageSetPiece): [string, IAutoMovieVector3] => [
          piece.node,
          piece.position,
        ],
      ),
    ]);

    set.forEach((piece: IAutoMovieStageSetPiece, i: number): void => {
      const path: string = `$input.set[${i}]`;
      claim(piece.node, `${path}.node`);

      if (piece.facingDeg !== undefined && piece.rotation !== undefined)
        out.push(
          "type",
          `${path}.rotation`,
          "set rotation and facingDeg are mutually exclusive",
          piece.rotation,
        );
      if (piece.rotation !== undefined) {
        const components: number[] = [
          piece.rotation.x,
          piece.rotation.y,
          piece.rotation.z,
          piece.rotation.w,
        ];
        const length: number = Math.hypot(...components);
        if (Math.abs(length - 1) > UNIT_QUATERNION_TOLERANCE)
          out.push(
            "range",
            `${path}.rotation`,
            `set rotation must be a unit quaternion, but length was ${length}`,
            piece.rotation,
          );
      }
      if (piece.scale !== undefined) {
        // A zero axis collapses volume and can leave planar geometry; a negative
        // axis mirrors the piece and reverses its orientation.
        const scale: IAutoMovieVector3 = AutoMovieEngineStaging.setPieceScale(piece.scale);
        if (
          ![scale.x, scale.y, scale.z].every((axis: number): boolean => axis > 0)
        )
          out.push(
            "range",
            `${path}.scale`,
            "set scale must be greater than zero on every axis",
            piece.scale,
          );
      }
    });

    let supportSpace: IAutoMovieSpace | undefined;
    if (staging.space !== undefined) {
      const validated: IAutoMovieValidation = AutoMovieEngineValidation.validateSpace({
        space: staging.space,
      });
      if (validated.success === false)
        for (const item of validated.violations)
          out.items.push(reRooted(item, "$input.space"));
      else supportSpace = staging.space;
    }
    const supports: NonNullable<IAutoMovieStagedSetSuccess["supports"]> =
      admitStageSupport(staging.actors, supportSpace, out);
    const fog: IAutoMovieFog | undefined = resolveStagedFog(
      staging.fog,
      staging.fogVisibility,
      out,
    );
    const medium: IAutoMovieMedium | undefined = resolveStagedMedium(
      staging,
      out,
    );
    if (staging.environment !== undefined) {
      const validated: IAutoMovieValidation = AutoMovieEngineValidation.validateSceneEnvironment({
        environment: staging.environment,
        lights: staging.lights.map(
          (
            light: IAutoMovieStageLight.IInput,
          ): Pick<IAutoMovieLight, "id" | "type" | "castShadow"> => ({
            id: light.node,
            type: AutoMovieEngineStaging.lightTypeOf(light),
            castShadow: light.castShadow,
          }),
        ),
      });
      // Light paths already name the staged lights, which share their indexes.
      if (validated.success === false)
        for (const item of validated.violations)
          out.items.push(
            item.path.startsWith("$input.lights[")
              ? item
              : reRooted(item, "$input.environment"),
          );
    }

    const cameraDirections: Map<IAutoMovieStageCamera, IAutoMovieVector3> =
      new Map();
    staging.cameras.forEach((camera: IAutoMovieStageCamera, i: number): void => {
      const path: string = `$input.cameras[${i}]`;
      claim(camera.node, `${path}.node`);
      const direction: IAutoMovieVector3 | undefined = validateStageCamera(
        camera,
        path,
        placedPoints,
        out,
      );
      if (direction !== undefined) cameraDirections.set(camera, direction);
    });

    staging.lights.forEach(
      (light: IAutoMovieStageLight.IInput, i: number): void => {
        const path: string = `$input.lights[${i}]`;
        claim(light.node, `${path}.node`);
        AutoMovieEngineStaging.validateLightPlacementShape(light, path, out);
      },
    );

    if (out.items.length > 0) return { success: false, violations: out.items };

    const nodes: IAutoMovieSceneNode[] = [
      ...staging.actors.map(
        (actor: IAutoMovieStageActor): IAutoMovieSceneNode => ({
          id: actor.node,
          model: cast.get(actor.node)!.modelRef ?? actor.node,
          transform: AutoMovieEngineTransform.of(
            actor.position,
            AutoMovieEngineQuaternion.fromAxisAngle(UP, actor.facingDeg),
          ),
          motion: null,
          pose: null,
        }),
      ),
      // Set pieces are scenery: static nodes of skeleton-less models, so the
      // guide passes describe a world, not a void.
      ...set.map(
        (piece: IAutoMovieStageSetPiece): IAutoMovieSceneNode => ({
          id: piece.node,
          model: piece.model,
          transform: AutoMovieEngineStaging.setPieceTransform(piece),
          motion: null,
          pose: null,
        }),
      ),
    ];
    const cameras: IAutoMovieCamera[] = staging.cameras.map(
      (camera: IAutoMovieStageCamera): IAutoMovieCamera => {
        return {
          id: camera.node,
          transform: AutoMovieEngineTransform.of(
            camera.position,
            lookRotation(cameraDirections.get(camera)!),
          ),
          fovY: camera.fovDeg,
          near: camera.near,
          far: camera.far,
          depthPrecision: { ...camera.depthPrecision },
          ...(camera.clearance === undefined
            ? {}
            : { clearance: AutoMovieEngineStaging.lowerCameraClearanceEnvelope(camera.clearance) }),
        };
      },
    );
    const lights: IAutoMovieLight[] = staging.lights.map(AutoMovieEngineStaging.lowerLightPlacement);
    const mounts: IAutoMovieStagedSet.IMount[] = staging.actors.flatMap(
      (actor: IAutoMovieStageActor): IAutoMovieStagedSet.IMount[] =>
        actor.attach === undefined
          ? []
          : [{ node: actor.node, binding: actor.attach }],
    );

    return {
      success: true,
      scene: {
        id: staging.scene.id,
        name: staging.scene.name,
        nodes,
        cameras,
        lights,
        // Always stated: `null` is the decision "no space, use the scalar
        // ground plane", not an absent field.
        space: staging.space ?? null,
        // Omitted when unstaged: most sets have no atmosphere, and writing
        // `fog: null` would change the bytes, and so the content digest, of
        // every production that never mentioned fog.
        ...(fog === undefined ? {} : { fog }),
        ...(medium === undefined ? {} : { medium }),
        ...(staging.environment === undefined
          ? {}
          : { environment: staging.environment }),
      },
      mounts,
      ...(supports.length === 0 ? {} : { supports }),
    };
  }

  /**
   * Bake the `attachTo` verb into the child object's follow clip, the per-frame
   * realisation of a rigid coupling to a parent's bone (a sword in a hand, a
   * prop on a saddle). The child is not a rig, so, like a projectile, it moves
   * by a node clip of translation and rotation tracks, not a pose motion.
   *
   * Each sample resolves the parent's posed skeleton at that instant through
   * {@link resolveAttachment}, which runs the parent's FK, to compose the
   * child's bone-local offset into the parent's model space, then composes that
   * onto the parent's world frame: its staged placement, or, when the parent
   * itself rides a coupling this shot, its ridden frame from
   * `parentTransformAt`:
   *
   * - `translation = parentPos + parentRot · childLocal.translation`
   * - `rotation = parentRot ∘ childLocal.rotation`
   *
   * The parent's scale is not applied, which matches the renderer for the
   * unit-scale actors staging places. Pass the same `jointAxes` the renderer
   * poses the parent with (`AutoMovieEngineHumanoidJointAxes`), plus the same
   * `restFrames` when parent clips are authored in clinical space, or the child
   * follows a bone where the renderer does not draw it. A parent with no motion
   * holds its rest pose.
   *
   * The clip is shot-local: N = max(1, round(duration × fps)) equal intervals
   * give N + 1 keys including both ends of [start, start + duration], with
   * duration set to `shotDuration`, the same convention as `cameraMotion`. Read
   * alone through `sampleClip` it clamps to the child's first frame before
   * `start`; playback reads it through `sampleClipSequence`, where it writes
   * nothing before `start` and holds its last frame after the coupling ends.
   * The clip id is `attach:<child>`; a caller baking several couplings of one
   * child suffixes repeats. Throws a `RangeError` for nonpositive duration or
   * fps, or an unsafe rounded interval count that cannot support an advancing
   * indexed loop. This representability gate is not a workload cap; callers
   * still own feasible memory use and representable distinct key times.
   */
  export function compileAttach(
    props: AutoMovieEngineFilmTypes.ICompileAttachProps,
  ): IAutoMovieClip {
    const fps: number = props.fps ?? 30;
    // `performShot` rejects a zero-span coupling before it reaches here; this
    // precondition, the one `projectileTrajectory` enforces, keeps any other
    // caller from baking duplicate key times.
    if (props.duration <= 0)
      throw new RangeError(
        `attach follow duration must be > 0 seconds, but was ${props.duration}`,
      );
    // A rate that is not positive would bake no key (NaN), one key
    // pair (zero or negative), or never stop sampling (infinity).
    if (fps <= 0)
      throw new RangeError(`attach follow fps must be > 0, but was ${fps}`);
    const count: number = Math.max(1, Math.round(props.duration * fps));
    // Both endpoints are emitted, so the key count itself must be exact.
    if (count >= Number.MAX_SAFE_INTEGER)
      throw new RangeError(
        "attach follow key count exceeds the safe integer range",
      );
    const attachment: IAutoMovieAttachment = {
      parentBone: props.bone,
      offset:
        props.offset === undefined
          ? IDENTITY_OFFSET
          : AutoMovieEngineTransform.of(
              props.offset.position,
              props.offset.rotation,
            ),
    };
    const demand: prepareSkeletonPoseResolution.IBoneDemand | undefined =
      props.poseResolution?.prepareBones(new Set([props.bone]));
    const resolution:
      | ReturnType<typeof AutoMovieEngineKinematics.preparePoseResolution>
      | undefined =
      demand === undefined
        ? undefined
        : AutoMovieEngineKinematics.preparePoseResolution();
    function boneAt(pose: IAutoMoviePose): IAutoMovieTransform {
      return resolveAttachment(
        pose,
        props.parentSkeleton,
        attachment,
        props.jointAxes,
        props.restFrames,
        demand,
        resolution,
      );
    }
    const parentMotion: IAutoMovieMotion | undefined = props.parentMotion;
    const restBone: IAutoMovieTransform | null =
      parentMotion === undefined
        ? boneAt({ skeleton: props.parentSkeleton.id, root: null, joints: [] })
        : null;

    const times: number[] = [];
    const pos: number[] = [];
    const rot: number[] = [];
    for (let i: number = 0; i <= count; ++i) {
      const t: number = props.start + (i / count) * props.duration;
      const local: IAutoMovieTransform =
        restBone ??
        boneAt(AutoMovieEngineMotionSampling.samplePose(parentMotion!, t));
      const parentWorld: IAutoMovieTransform =
        props.parentTransformAt?.(t) ?? props.parentTransform;
      const worldPos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        parentWorld.translation,
        AutoMovieEngineQuaternion.rotateVector(
          parentWorld.rotation,
          local.translation,
        ),
      );
      const worldRot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        parentWorld.rotation,
        local.rotation,
      );
      times.push(t);
      pos.push(worldPos.x, worldPos.y, worldPos.z);
      rot.push(worldRot.x, worldRot.y, worldRot.z, worldRot.w);
    }
    return {
      id: `attach:${props.child}`,
      name: null,
      duration: props.shotDuration,
      loop: false,
      tracks: [
        {
          channel: { kind: "node", node: props.child, path: "translation" },
          times,
          values: pos,
          interpolation: "linear",
        },
        {
          channel: { kind: "node", node: props.child, path: "rotation" },
          times,
          values: rot,
          interpolation: "linear",
        },
      ],
    };
  }

  /**
   * Bake the object couplings a shot carries, the per-beat `attachTo` handoffs
   * and the persistent staged `mounts`, into follow clips once the
   * parents' poses have compiled.
   *
   * `attachTo`, already validated by `performShot`'s action scan, rides the
   * child on the parent's bone in scene space and emits the grab, attach,
   * detach and release {@link handoffEvents}. Each staged mount descends through
   * the same baker, {@link compileAttach}, spanning the whole shot, so a rider
   * rides every beat without re-issuing `attachTo`; an explicit `attachTo` for
   * the same child this shot replaces its mount, and a mount emits no handoff
   * events because it is standing scene state. A mount's parent rig and bone
   * are validated here, since staging placed the parent without skeletons, and
   * returned as violations.
   *
   * Couplings chain: a parent that is itself a coupled child this shot,
   * such as a rider mounted on an animal and carrying a pole, is baked first,
   * and its riders compose onto its baked frame per sample through any depth.
   * That frame is read from all of the parent's baked clips through
   * {@link bakedTransformFromClipsAt}, the channel authority playback uses, so
   * before the parent's first coupling starts its riders follow its staged
   * placement and across a handoff they follow whichever coupling is in effect.
   * A coupling cycle has no world composition, so its members are reported in
   * one violation and never baked.
   *
   * Returns the baked clips in bake order, parents before riders, with a
   * child's attach clips in start order and repeats suffixed
   * `attach:<child>:2`, ...; the handoff events; and the violations.
   */
  export function coupleObjects(
    props: AutoMovieEngineFilmTypes.ICoupleObjectsProps,
  ): IAutoMovieCoupleObjects.IResult {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const claimed: Set<string> = new Set(
      props.attachments.flatMap((job: IAutoMovieAttachJob): string[] =>
        childrenOf(job.action),
      ),
    );
    const mounts: IAutoMovieStagedSet.IMount[] = props.mounts.filter(
      (mount: IAutoMovieStagedSet.IMount): boolean => !claimed.has(mount.node),
    );

    // The shot's coupling graph: coupled child -> the parents it rides. A
    // claimed child's mount was filtered above, so its edge is absent.
    const parentsOf: Map<string, Set<string>> = new Map();
    function addEdge(child: string, parent: string): void {
      const set: Set<string> = parentsOf.get(child) ?? new Set<string>();
      set.add(parent);
      parentsOf.set(child, set);
    }
    for (const job of props.attachments)
      for (const child of childrenOf(job.action))
        addEdge(child, job.action.parent);
    for (const mount of mounts) addEdge(mount.node, mount.binding.parent);

    // Cycle gate and bake order (#1140): walk each child up its parent edges. A
    // cycle is reported whole and its members are never baked; the post-order
    // visits every coupled parent before its riders.
    const order: string[] = [];
    const visited: Set<string> = new Set();
    const cyclic: Set<string> = new Set();
    const stack: string[] = [];
    const active: Map<string, number> = new Map();
    function visit(node: string): void {
      if (visited.has(node)) return;
      const at: number | undefined = active.get(node);
      if (at !== undefined) {
        const cycle: string[] = stack.slice(at);
        for (const member of cycle) cyclic.add(member);
        out.push(
          "type",
          "$input",
          `object couplings form a cycle (${[...cycle, node].join(" → ")}); a coupling chain must end on a parent that rides nothing`,
          cycle,
        );
        return;
      }
      // `node` is always a graph key: the top-level loop iterates the keys and
      // the recursion is gated on `parentsOf.has(parent)`. A cycle return leaves
      // that frame's node unmarked, so the post-order add is unconditional.
      active.set(node, stack.length);
      stack.push(node);
      for (const parent of parentsOf.get(node)!)
        if (parentsOf.has(parent)) visit(parent);
      stack.pop();
      active.delete(node);
      visited.add(node);
      order.push(node);
    }
    for (const child of parentsOf.keys()) visit(child);

    const nodes: Map<string, IAutoMovieSceneNode> = new Map(
      props.scene.nodes.map(
        (node: IAutoMovieSceneNode): [string, IAutoMovieSceneNode] => [
          node.id,
          node,
        ],
      ),
    );
    const bakedByNode: Map<string, IAutoMovieClip[]> = new Map();
    const clips: IAutoMovieClip[] = [];
    const context: ICoupleContext = {
      nodes,
      motions: props.motions,
      skeleton: props.skeleton,
      jointAxes: props.jointAxes,
      restFrames: props.restFrames,
      prepareRig: props.prepareRig,
      duration: props.duration,
      // A parent with no baked follow of its own stands on its staged placement
      // all shot, the static path; one with baked follows reads them the way
      // playback does and stands staged wherever none is in effect yet.
      parentPathOf: (parent: string): ParentPath | undefined => {
        const baked: IAutoMovieClip[] | undefined = bakedByNode.get(parent);
        return baked === undefined
          ? undefined
          : (t: number): IAutoMovieTransform | null =>
              bakedTransformFromClipsAt(baked, parent, t);
      },
      keep: (child: string, clip: IAutoMovieClip): void => {
        const list: IAutoMovieClip[] = bakedByNode.get(child) ?? [];
        list.push(clip);
        bakedByNode.set(child, list);
        clips.push(clip);
      },
    };
    const jobsByChild: Map<string, IAutoMovieAttachJob[]> = new Map();
    for (const job of props.attachments)
      for (const child of childrenOf(job.action)) {
        const list: IAutoMovieAttachJob[] = jobsByChild.get(child) ?? [];
        list.push(job);
        jobsByChild.set(child, list);
      }
    const mountByChild: Map<string, IAutoMovieStagedSet.IMount> = new Map(
      mounts.map(
        (
          mount: IAutoMovieStagedSet.IMount,
        ): [string, IAutoMovieStagedSet.IMount] => [mount.node, mount],
      ),
    );

    const events: IAutoMovieInteractionEvent[] = [];
    for (const child of order) {
      if (cyclic.has(child)) continue; // unresolvable; the violation stands
      const jobs: IAutoMovieAttachJob[] | undefined = jobsByChild.get(child);
      if (jobs !== undefined) bakeAttachFollows(child, jobs, context, events);
      else bakeMountFollow(mountByChild.get(child)!, context, out);
    }
    return { clips, events, violations: out.items };
  }

  /** Compile one registered shot through the film owner. */
  export function compileDefinedShot<Context>(
    props: IAutoMovieCompileDefinedShot.IProps<Context>,
  ): IAutoMovieCompiledDefinedShot {
    let program: IAutoMovieShotProgram;
    try {
      program = props.shot.build(props.context);
    } catch (error) {
      return {
        success: false,
        diagnostics: [
          {
            code: "builder-failed",
            phase: "build",
            path: "$shot.build",
            fact: `The registered builder threw ${errorText(error)}.`,
            impact:
              "No deterministic program exists, so stage and motion validation cannot run.",
            recovery:
              "Correct the named source operation or precondition and return an IAutoMovieShotProgram synchronously.",
          },
        ],
      };
    }

    let phase: IAutoMovieAuthoringDiagnostic["phase"] = "build";
    try {
      const contract: IAutoMovieAuthoringDiagnostic[] =
        validateShotProgramContract(props.shot, program);
      if (contract.length !== 0) return { success: false, diagnostics: contract };

      phase = "stage";
      const advice: IAutoMovieAuthoringDiagnostic[] = validateShotPhysicsAdvice(
        props.runtime.advice ?? [],
      );
      if (advice.length !== 0) return { success: false, diagnostics: advice };

      const authoredStage: IAutoMovieStagedSet = stageScene(
        program.script,
        program.stage,
      );
      if (authoredStage.success === false)
        return {
          success: false,
          diagnostics: fromViolations(
            "stage",
            "stage-invalid",
            authoredStage.violations,
          ),
        };

      phase = "blocking";
      const blocked: IAutoMovieBlockedBeat = blockBeat(
        program.script,
        authoredStage,
        program.blocking,
        props.runtime.previous,
      );
      if (blocked.success === false)
        return {
          success: false,
          diagnostics: fromViolations(
            "blocking",
            "blocking-invalid",
            blocked.violations,
          ),
        };

      phase = "stage";
      const prior: IPriorActors | null =
        blocked.previous === null
          ? null
          : new Map(
              blocked.previous.actors.map(
                (
                  actor: IAutoMovieBeatEndActorState,
                ): [string, IAutoMovieBeatEndActorState] => [actor.node, actor],
              ),
            );
      const resumedStage: IAutoMovieStagedSet =
        prior === null
          ? authoredStage
          : stageScene(program.script, resumeStage(program.stage, prior));
      if (resumedStage.success === false)
        return {
          success: false,
          diagnostics: fromViolations(
            "stage",
            "stage-invalid",
            resumedStage.violations,
          ),
        };
      const staged: IAutoMovieStagedSetSuccess = resumePoses(resumedStage, prior);

      phase = "performance";
      const performed: IAutoMoviePerformedShot = performShot({
        script: program.script,
        staged,
        performance: program.performance,
        synthesize: props.runtime.synthesize,
        skeleton: props.runtime.skeleton,
        models: props.runtime.models,
        formations: props.runtime.formations,
        formationMotions: props.runtime.formationMotions,
        lightMotions: props.runtime.lightMotions,
        practicalLights: props.runtime.practicalLights,
        practicalSurfaces: program.practicalSurfaces,
        polygonBodyCues: program.polygonBodyCues,
        objectMotions: props.runtime.objectMotions,
        props: props.runtime.props,
        frameFormat: props.runtime.frameFormat,
        cameraClearance: props.runtime.cameraClearance,
        hasActorContext: props.runtime.hasActorContext,
        jointAxes: props.runtime.jointAxes,
        restFrames: props.runtime.restFrames,
        targetAt: props.runtime.targetAt,
        gaits: props.runtime.gaits,
        blocking: blocked.blocking,
        shotId: props.shot.id,
        previous: blocked.previous,
        surfaceGraphics: program.surfaceGraphics,
        flames: program.flames,
        fonts: props.runtime.fonts,
      });
      if (performed.success === false)
        return {
          success: false,
          diagnostics: fromViolations(
            "performance",
            "performance-invalid",
            performed.violations,
          ),
        };

      const motions: IAutoMovieMotion[] = Object.values(performed.motions);
      const source: IAutoMovieShotSourceOutput = {
        eventSamples: structuredClone(program.eventSamples),
        scene: staged.scene,
        motions,
        shot: performed.shot,
      };
      phase = "contract";
      const measured: IAutoMovieRealizeShotContract.IResult = realizeShotContract(
        {
          contract: {
            ...props.shot.contract,
            id: props.shot.id,
            source: {
              module: `<defineShot:${props.shot.id}>`,
              export: props.shot.id,
            },
          },
          production: null,
          frameFormat: props.runtime.frameFormat,
          world: props.runtime.world ?? null,
          formations: props.runtime.formationDesigns ?? new Map(),
          compiled: {
            ...source,
            models: [...(props.runtime.models ?? [])],
            formations: [...(props.runtime.formations ?? [])],
            // The cues the camera solve read, so the readability grade measures
            // the unit where the camera framed it rather than where it started.
            formationMotions: [...(props.runtime.formationMotions ?? [])],
          },
          skeleton: props.runtime.skeleton,
          collisions: props.runtime.collisions ?? [],
        },
      );
      if (measured.diagnostics.length !== 0)
        return {
          success: false,
          diagnostics: measured.diagnostics.map(
            (
              diagnostic: IAutoMovieDiagnostic,
            ): IAutoMovieAuthoringDiagnostic => ({
              code: "contract-realization-failed",
              phase: "contract",
              path: diagnostic.path ?? "$shot.contract",
              fact: diagnostic.message,
              impact:
                "Independent scene, motion, event, or camera evidence does not realize the registered shot contract.",
              recovery:
                "Correct the authored stage, performance, event sample, or camera named by the fact; do not change contract prose to echo the current output.",
            }),
          ),
        };

      phase = "continuity";
      const replantedNodes: Set<string> = new Set(
        performed.plants.map(
          (entry: IAutoMoviePerformedShotSuccess["plants"][number]): string =>
            entry.node,
        ),
      );
      const continuityProps: IAutoMovieResolveBeatProps = {
        beat: props.shot.contract.beat,
        scene: staged.scene,
        shot: performed.shot,
        motions,
        mounts: staged.mounts,
        plants: [
          ...(props.runtime.plants ?? []).filter(
            (
              entry: NonNullable<IAutoMovieResolveBeatProps["plants"]>[number],
            ): boolean => replantedNodes.has(entry.node) === false,
          ),
          ...performed.plants,
        ],
      };
      return {
        success: true,
        source,
        continuity: {
          opening: resumeOpeningSnapshot(
            resolveBeatOpening(continuityProps),
            prior,
            staged.supports,
          ),
          closing: resolveBeatEnd(continuityProps),
        },
        realization: measured.realization,
        advice: structuredClone(props.runtime.advice ?? []),
      };
    } catch (error) {
      return {
        success: false,
        diagnostics: [
          {
            code: "pipeline-failed",
            phase,
            path: `$${phase}`,
            fact: `The ${phase} pipeline threw ${errorText(error)}.`,
            impact:
              "The public authoring boundary cannot publish a partially measured or partially validated shot.",
            recovery:
              "Correct the runtime capability, authored value, or duplicate continuity input named by the fact, then compile the same registered export again.",
          },
        ],
      };
    }
  }

  /** Gate one positional target and resolve it to a world point, or null. */
  export function resolvePerformShotTarget(
    context: Pick<
      IAutoMovieEnginePerformShotGateContext,
      | "out"
      | "nodeIds"
      | "nodePositions"
      | "formationPoints"
      | "formationById"
      | "skeleton"
      | "hasActorContext"
      | "targetAt"
    >,
    props: IAutoMovieResolvePerformShotTarget.IProps,
  ): IAutoMovieVector3 | null {
    const target: IAutoMovieActionTarget = props.target;
    const path: string = props.path;
    const subject: string = props.subject;
    if (props.formationsFramed === false && target.kind === "group") {
      const named: readonly string[] = target.formations ?? [];
      if (named.length > 0) {
        context.out.push(
          "type",
          path,
          `${subject} must resolve to a point (${AutoMovieEnginePositionalTargetShape}), but its group names formation ${named
            .map((formation: string): string => `"${formation}"`)
            .join(
              ", ",
            )}: a formation is a mass a camera frames, not one body with one point to aim at; name the staged nodes to aim at instead`,
          target,
        );
        return null;
      }
    }
    if (!validateTargetIds(context, target, path, props.label)) return null;
    if (
      target.kind === "direction" ||
      target.kind === "offscreen" ||
      (target.kind === "node" && !context.nodePositions.has(target.node)) ||
      (target.kind === "group" &&
        target.nodes.length + (target.formations?.length ?? 0) === 0)
    ) {
      context.out.push(
        "type",
        path,
        `${subject} must resolve to a point (${AutoMovieEnginePositionalTargetShape}), but ${positionalTargetFault(target)}`,
        target,
      );
      return null;
    }
    const point: IAutoMovieVector3 | null | undefined =
      context.targetAt?.(target, props.seconds) ??
      resolveTargetPoint(target, context.nodePositions, context.formationPoints);
    if (point === null || point === undefined) {
      context.out.push(
        "type",
        path,
        `${subject} must resolve to a point (${AutoMovieEnginePositionalTargetShape}), but ${positionalTargetFault(target)}`,
        target,
      );
      return null;
    }
    return point;
  }

  /** Build the framing reader for one already-gated camera subject. */
  export function createPerformShotSubjectFramer(
    context: AutoMovieEngineFilmTypes.ICreatePerformShotSubjectFramerContext,
    props: IAutoMovieCreatePerformShotSubjectFramer.IProps,
  ): (on: IAutoMovieActionTarget, start?: number) => IAutoMovieFramedSubject {
    const stagedNodes: Map<string, IAutoMovieSceneNode> = new Map(
      context.staged.scene.nodes.map(
        (entry: IAutoMovieSceneNode): [string, IAutoMovieSceneNode] => [
          entry.id,
          entry,
        ],
      ),
    );
    const drivenNodes: Set<string> = new Set();
    for (const clip of props.objectMotions)
      for (const track of clip.tracks)
        if (track.channel.kind === "node" && track.channel.path === "translation")
          drivenNodes.add(track.channel.node);
    /*
     * Prepare a node's model-space extent, with a rig fallback when the model has
     * no measured extent.
     */
    function nodeExtent(node: string): IAutoMovieSubjectBox {
      const staffed: IAutoMovieSceneNode | undefined = stagedNodes.get(node);
      const model: IAutoMovieModel | undefined =
        staffed === undefined
          ? undefined
          : (props.models ?? []).find(
              (entry: IAutoMovieModel): boolean => entry.id === staffed.model,
            );
      const extent: IAutoMovieSubjectBox | null =
        model === undefined ? null : computeModelRestExtent(model);
      const rig: IAutoMovieSkeleton | null =
        extent === null ? context.skeleton(node) : null;
      return nodeSubjectExtent(
        extent,
        rig === null ? null : computeRestHeight(rig),
      );
    }
    /*
     * The staged rotation and scale of a node, at a supplied translation.
     */
    function placement(
      node: string | null,
      translation: IAutoMovieVector3,
    ): IAutoMovieTransform {
      const staffed: IAutoMovieSceneNode | undefined =
        node === null ? undefined : stagedNodes.get(node);
      return {
        translation,
        rotation: staffed?.transform.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
        scale: staffed?.transform.scale ?? { x: 1, y: 1, z: 1 },
      };
    }
    return (
      on: IAutoMovieActionTarget,
      start: number = 0,
    ): IAutoMovieFramedSubject => {
      if (on.kind === "group") {
        const nodes: IGroupNodeFraming[] = [];
        let actorDriven: boolean = false;
        for (const node of on.nodes) {
          const point: IAutoMovieVector3 | undefined =
            context.nodePositions.get(node);
          if (point === undefined) continue;
          const at: ((seconds: number) => IAutoMovieVector3) | null =
            actorMovementOf(props, node, point);
          actorDriven ||= at !== null;
          nodes.push({ node, extent: nodeExtent(node), at: at ?? (() => point) });
        }
        const movingNodes: boolean = on.nodes.some((node: string): boolean =>
          drivenNodes.has(node),
        );
        const formations: Pick<
          IAutoMovieFormationSubjectBox.IProps,
          "formation" | "member"
        >[] = [];
        for (const id of on.formations ?? []) {
          const formation: IAutoMovieCompiledFormation | undefined =
            context.formationById.get(id);
          if (formation !== undefined)
            formations.push({
              formation,
              member: formationMemberExtent(formation, props.models),
            });
        }
        /*
         * Evaluate all group boxes on one freshly sampled shot instant.
         */
        function groupBox(seconds: number): IAutoMovieSubjectBox | null {
          const channels:
            | ReadonlyMap<string, IAutoMovieSampledChannel>
            | undefined = movingNodes
            ? AutoMovieEngineSequence.sampleClipSequence(props.objectMotions, seconds)
            : undefined;
          return unionSubjectBoxes([
            ...nodes.map(
              ({ node, extent, at }: IGroupNodeFraming): IAutoMovieSubjectBox =>
                nodeSubjectBox(
                  (channels !== undefined && drivenNodes.has(node)
                    ? bakedTransformFromChannels(channels, node)
                    : null) ?? placement(node, at(seconds)),
                  extent,
                ),
            ),
            ...formations.map(
              ({ formation, member }): IAutoMovieSubjectBox =>
                formationSubjectBox({
                  formation,
                  member,
                  motions: props.formationMotions,
                  seconds,
                }),
            ),
          ]);
        }
        const opening: IAutoMovieSubjectBox | null = groupBox(start);
        // Resolution depends on staged identities, which stay fixed across samples.
        if (opening !== null) {
          const framed: IAutoMovieFramedBox = framedBoxOf(opening);
          const moving: boolean =
            actorDriven ||
            movingNodes ||
            (on.formations ?? []).some((id: string): boolean =>
              props.formationMotions.some(
                (cue: IAutoMovieFormationMotion): boolean => cue.formation === id,
              ),
            );
          return {
            base: framed.base,
            height:
              framed.height >= AutoMovieEngineMinMeasuredSubjectHeight
                ? framed.height
                : AutoMovieEngineDefaultSubjectHeight,
            radius: framed.radius,
            at: moving
              ? (seconds: number): IAutoMovieVector3 =>
                  framedBoxOf(groupBox(seconds)!).base
              : null,
          };
        }
      }
      const point: IAutoMovieVector3 = resolvedPerformShotPoint(context, on);
      const node: string | null = on.kind === "node" ? on.node : null;
      const extent: IAutoMovieSubjectBox =
        node === null ? nodeSubjectExtent(null, null) : nodeExtent(node);
      const actorAt: ((seconds: number) => IAutoMovieVector3) | null =
        node === null ? null : actorMovementOf(props, node, point);
      if (node !== null && drivenNodes.has(node)) {
        const driven: string = node;
        function frameAt(seconds: number): IAutoMovieFramedBox {
          return framedBoxOf(
            nodeSubjectBox(
              bakedTransformFromChannels(
                AutoMovieEngineSequence.sampleClipSequence(props.objectMotions, seconds),
                driven,
              ) ?? placement(driven, actorAt?.(seconds) ?? point),
              extent,
            ),
          );
        }
        return {
          ...frameAt(start),
          at: (seconds: number): IAutoMovieVector3 => frameAt(seconds).base,
        };
      }
      const framed: IAutoMovieFramedBox = framedBoxOf(
        nodeSubjectBox(placement(node, point), extent),
      );
      const shift: IAutoMovieVector3 = {
        x: framed.base.x - point.x,
        y: framed.base.y - point.y,
        z: framed.base.z - point.z,
      };
      const targetAt: IAutoMovieEnginePerformShotGateContext["targetAt"] =
        context.targetAt;
      const animated: ((seconds: number) => IAutoMovieVector3) | null =
        on.kind === "bone" && targetAt !== undefined
          ? (seconds: number): IAutoMovieVector3 => targetAt(on, seconds) ?? point
          : actorAt;
      const at: ((seconds: number) => IAutoMovieVector3) | null =
        animated === null
          ? null
          : (seconds: number): IAutoMovieVector3 => {
              const value: IAutoMovieVector3 = animated(seconds);
              return {
                x: value.x + shift.x,
                y: value.y + shift.y,
                z: value.z + shift.z,
              };
            };
      return {
        base: at?.(start) ?? framed.base,
        height: framed.height,
        radius: framed.radius,
        at,
      };
    };
  }

  /** Resolve an already-gated target at the shot's opening. */
  export function resolvedPerformShotPoint(
    context: AutoMovieEngineFilmTypes.IResolvedPerformShotPointContext,
    target: IAutoMovieActionTarget,
  ): IAutoMovieVector3 {
    const live: IAutoMovieVector3 | null | undefined = context.targetAt?.(
      target,
      0,
    );
    if (live !== null && live !== undefined) return live;
    return resolveTargetPoint(
      target,
      context.nodePositions,
      context.formationPoints,
    )!;
  }

  /** Sample a practical surface material at a shot-local instant. */
  export function samplePracticalSurfaceMaterial(
    shot: Pick<IAutoMovieShot, "duration" | "practicalSurfaces">,
    node: string,
    part: string,
    time: number,
  ): string | undefined {
    if (time < 0 || time >= shot.duration) return undefined;
    const track: IAutoMoviePracticalSurfaceTrack | undefined =
      shot.practicalSurfaces?.find(
        (entry: IAutoMoviePracticalSurfaceTrack): boolean =>
          entry.node === node && entry.part === part,
      );
    if (track === undefined) return undefined;

    return samplePracticalSurfaceTrackMaterial(track, time);
  }

  /** Project admitted shot markers through each play of a sequence. */
  export function sequenceEditorialMarkerTimeline(
    sequence: Pick<IAutoMovieSequence, "shots">,
    { timeline, shotById }: ISequenceEditorialMarkerTimelineProps,
  ): IAutoMoviePlaybackEditorialMarker[] {
    const markers: IAutoMoviePlaybackEditorialMarker[] = [];

    for (const entry of timeline.entries) {
      const shot: Pick<
        IAutoMovieShot,
        "duration" | "editorialMarkers"
      > = shotById.get(entry.shot)!.shot;
      const sourceStart: number = entry.offset;
      const source: IAutoMovieSequenceEntry = sequence.shots[entry.entry]!;
      const sourceDuration: number = source.trim?.duration ?? shot.duration;
      const trimEnd: number = sourceStart + sourceDuration;

      // A rounded-down zero-width source interval still has an authored
      // duration. Keep that boundary separate from the next cut's source start.
      const next: IAutoMoviePlaybackEntry | undefined =
        timeline.entries[entry.entry + 1];
      const sourceEnd: number =
        source.exactSourceEnd ??
        (source.trim !== null &&
        trimEnd > sourceStart &&
        next !== undefined &&
        next.shot === entry.shot &&
        sequence.shots[next.entry]!.transition === null &&
        next.offset > sourceStart &&
        Math.abs(next.offset - trimEnd) <= Number.EPSILON * trimEnd
          ? next.offset
          : trimEnd);
      const rate: number = entry.playbackRate ?? 1;
      const outputEnd: number = entry.start + entry.played;
      const collapsed: boolean = sourceEnd === sourceStart;
      for (const marker of shot.editorialMarkers ?? []) {
        const isPoint: boolean = marker.startSeconds === marker.endSeconds;
        const retainedStartSeconds: number = Math.max(
          marker.startSeconds,
          sourceStart,
        );
        const retainedEndSeconds: number = Math.min(marker.endSeconds, sourceEnd);
        if (
          isPoint
            ? marker.startSeconds < sourceStart ||
              (marker.startSeconds !== sourceStart &&
                marker.startSeconds >= sourceEnd)
            : collapsed
              ? marker.startSeconds > sourceStart ||
                marker.endSeconds <= sourceStart
              : retainedStartSeconds >= retainedEndSeconds
        )
          continue;

        const outputStartSeconds: number = Math.min(
          outputEnd,
          entry.start + (retainedStartSeconds - sourceStart) / rate,
        );
        markers.push({
          id: marker.id,
          label: marker.label,
          startSeconds: marker.startSeconds,
          endSeconds: marker.endSeconds,
          entry: entry.entry,
          shot: entry.shot,
          retainedStartSeconds,
          retainedEndSeconds,
          outputStartSeconds,
          outputEndSeconds: isPoint
            ? outputStartSeconds
            : retainedEndSeconds === sourceEnd
              ? outputEnd
              : Math.min(
                  outputEnd,
                  entry.start + (retainedEndSeconds - sourceStart) / rate,
                ),
        });
      }
    }

    return markers.sort(
      (
        a: IAutoMoviePlaybackEditorialMarker,
        b: IAutoMoviePlaybackEditorialMarker,
      ): number =>
        a.outputStartSeconds - b.outputStartSeconds ||
        a.entry - b.entry ||
        AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
  }

  /**
   * Create the reference actor action callback from borrowed contexts and
   * placements. It supports gait locomotion, hold, gaze, expression, reference
   * gestures, analytic arm targets and ROM-bounded reactions; unknown actors or
   * unsupported/unresolvable content return null. Duplicate gait names throw at
   * construction.
   */
  export function makeActorSynthesizer(
    contexts: Map<string, IAutoMovieActorContext>,
    placements: Map<string, IAutoMovieVector3>,
    boneTargetAt?: (
      target: IAutoMovieActionTarget,
      seconds: number,
    ) => IAutoMovieVector3 | null,
    actorFrameAt?: (
      actor: string,
      seconds: number,
    ) => IAutoMovieActorWorldFrame | null,
  ): IAutoMovieActionSynthesizer {
    for (const [actor, ctx] of contexts) assertUniqueActorGaits(actor, ctx.gaits);
    return (
      action: IAutoMovieActionCall,
      actor: string,
      previous?: IAutoMovieBeatEndState | null,
    ): IAutoMovieMotion | null => {
      const live: IMakeActorSynthesizerLive = resumeActorSynthesisRuntime(
        contexts,
        placements,
        previous,
      );
      const nodes: Map<string, IAutoMovieVector3> = live.nodes;
      const known: IAutoMovieActorContext | undefined = live.contexts.get(actor);
      if (known === undefined) return null;
      // Hoisted function declarations below do not see the narrowing above.
      const ctx: IAutoMovieActorContext = known;
      const staticFrame: IAutoMovieActorWorldFrame = actorContextWorldFrame(ctx);
      function frameAt(seconds: number): IAutoMovieActorWorldFrame {
        return actorFrameAt?.(actor, seconds) ?? staticFrame;
      }
      function resolveTarget(
        target: IAutoMovieActionTarget,
        table: Map<string, IAutoMovieVector3>,
        seconds: number,
      ): IAutoMovieVector3 | null {
        return target.kind === "bone"
          ? (boneTargetAt?.(target, seconds) ?? null)
          : resolveTargetPoint(target, table);
      }
      if (action.verb === "locomote") {
        const gait: IAutoMovieGait | undefined = ctx.gaits.find(
          (g: IAutoMovieGait): boolean => g.name === action.gait,
        );
        if (gait === undefined) return null;
        const phase: number = ctx.gaitPhase ?? 0;
        const previousPeriod: number | undefined = ctx.gaitPeriod;
        const cycle: IAutoMovieMotion = seedRestArticulation(
          gaitMotion(
            `${actor}:${action.gait}`,
            ctx.skeleton,
            gait,
            GAIT_SAMPLES,
            previousPeriod !== undefined &&
              previousPeriod > 0 &&
              previousPeriod !== gait.period
              ? (phase / previousPeriod) * gait.period
              : phase,
          ),
          ctx.restPose,
        );
        const dest: IAutoMovieVector3 | null = resolveTarget(
          action.to,
          nodes,
          action.start,
        );

        if (dest === null) return fitDeclaredSpan(cycle, action.duration); // relative/unresolved → step in place

        const local: IAutoMovieVector3 = actorPointInModelSpace(
          dest,
          staticFrame,
        );
        const displacement: IMakeActorSynthesizerDisplacement =
          classifyLocomoteGroundDisplacement(local);
        if (displacement.alreadyThere)
          return fitDeclaredSpan(cycle, action.duration); // already there → step in place

        if (displacement.verticalOnly) return null;

        const travelSpeed: number =
          ctx.speed * (displacement.travelDistance / displacement.groundDistance);
        return fitDeclaredSpan(
          locomoteMotion(
            `${actor}:${action.gait}:travel`,
            cycle,
            displacement.travelDistance,
            travelSpeed,
            local,
            action.faceTravel === true,
          ),
          action.duration,
        );
      }
      if (action.verb === "hold")
        return holdMotion(
          `${actor}:hold`,
          ctx.skeleton,
          ctx.restPose,
          action.duration,
        );
      if (action.verb === "lookAt") {
        const look: IAutoMovieLookAtAction = action;
        const aimPoints: Map<string, IAutoMovieVector3> = actorAimPoints(
          live.contexts,
          nodes,
        );

        const duration: number = action.duration === "auto" ? 1 : action.duration;

        function poseAt(time: number): IAutoMoviePose | null {
          const frame: IAutoMovieActorWorldFrame = frameAt(look.start + time);
          const eye: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
              x: 0,
              y: ctx.eyeHeight,
              z: 0,
            }),
          );
          const target: IAutoMovieVector3 | null = resolveTarget(
            look.to,
            aimPoints,
            look.start + time,
          );
          if (target === null) return null;
          const { yawDeg, pitchDeg }: IAutoMovieYawPitch = aimYawPitch(
            eye,
            target,
            frame.facingDeg,
          );
          return {
            skeleton: ctx.skeleton,
            root: null,
            joints: gazeChainJointsImplementation.run({
              rig: ctx.rig ?? null,
              flexionDeg: -pitchDeg,
              twistDeg: yawDeg,
            }),
          };
        }
        if (
          action.to.kind === "bone" ||
          (actorFrameAt?.(actor, action.start) ?? null) !== null
        )
          return createDynamicActorPoseClip({
            id: `${actor}:lookAt`,
            skeleton: ctx.skeleton,
            duration,
            poseAt,
          });
        const pose: IAutoMoviePose | null = poseAt(0);
        return pose === null
          ? null
          : {
              id: `${actor}:lookAt`,
              skeleton: ctx.skeleton,
              duration,
              loop: false,
              keyframes: [
                {
                  time: 0,
                  pose,
                  expression: null,
                  easing: "linear",
                  bezier: null,
                },
                {
                  time: duration,
                  pose,
                  expression: null,
                  easing: "linear",
                  bezier: null,
                },
              ],
            };
      }
      if (action.verb === "emote") {
        const duration: number = action.duration === "auto" ? 1 : action.duration;
        const expression: IMakeActorSynthesizerExpression = {
          preset: action.preset,
          intensity: action.intensity,
          blendshapes: null,
        };
        function frame(time: number): IAutoMovieKeyframe {
          return {
            time,
            pose: { skeleton: ctx.skeleton, root: null, joints: [] },
            expression,
            easing: "linear",
            bezier: null,
          };
        }
        return {
          id: `${actor}:emote`,
          skeleton: ctx.skeleton,
          duration,
          loop: false,
          keyframes: [frame(0), frame(duration)],
        };
      }
      if (action.verb === "gesture") {
        const duration: number = action.duration === "auto" ? 1 : action.duration;

        if (action.kind === "point" && ctx.rig !== undefined) {
          return synthesizeActorReach({
            kind: "point",
            action,
            duration,
            actor,
            ctx,
            nodes,
            staticFrame,
            frameAt,
            actorFrameAt,
            resolveTarget,
          });
        }

        if (action.kind === "strike" && ctx.rig !== undefined) {
          return synthesizeActorReach({
            kind: "strike",
            action,
            duration,
            actor,
            ctx,
            nodes,
            staticFrame,
            frameAt,
            actorFrameAt,
            resolveTarget,
          });
        }

        return gestureMotion(
          `${actor}:${action.kind}`,
          ctx.skeleton,
          action.kind,
          duration,
        );
      }
      if (action.verb === "reach") {
        return synthesizeActorReach({
          kind: "reach",
          action,
          actor,
          ctx,
          nodes,
          staticFrame,
          frameAt,
          actorFrameAt,
          resolveTarget,
        });
      }
      if (action.verb === "react") {
        if (ctx.rig === undefined) return null;
        const duration: number =
          action.duration === "auto" ? 0.5 : action.duration;
        const magnitude: number =
          REACT_MAX_DEFLECTION *
          Math.max(0, Math.min(1, action.force)) *
          (action.unbalance === true ? REACT_UNBALANCE_GAIN : 1);

        const source: IAutoMovieVector3 | null = resolveTarget(
          action.from,
          nodes,
          action.start,
        );
        const facing: number = (ctx.facingDeg * Math.PI) / 180;
        const forward: IMakeActorSynthesizerForward = {
          x: Math.sin(facing),
          y: 0,
          z: Math.cos(facing),
        };

        const right: IMakeActorSynthesizerRight = {
          x: -Math.cos(facing),
          y: 0,
          z: Math.sin(facing),
        };
        let push: IAutoMovieRecoilPush;
        if (source === null)
          push = { flexion: -magnitude }; // unknown → snap back
        else {
          const away: IMakeActorSynthesizerAway = {
            x: ctx.position.x - source.x,
            y: 0,
            z: ctx.position.z - source.z,
          };
          const dir: IAutoMovieVector3 =
            AutoMovieEngineVector3.length(away) < 1e-6
              ? forward
              : AutoMovieEngineVector3.normalize(away);
          push = {
            flexion: AutoMovieEngineVector3.dot(dir, forward) * magnitude,
            abduction: AutoMovieEngineVector3.dot(dir, right) * magnitude,
          };
        }
        return reactMotion(
          `${actor}:react`,
          ctx.rig,
          push,
          [...REACT_CHAIN],
          duration,
        );
      }
      return null;
    };
  }
  /**
   * Compile admitted actions through an injected synthesizer into exact
   * actor-keyed timelines and deterministic region-loss reports. Null synthesis
   * is skipped; repeat expands one returned cycle, same-region nonoverlapping
   * actions arrange into lanes, and concurrent lanes layer sampled poses.
   */
  export function compilePerformance(
    actions: IAutoMovieActionCall[],
    synthesize: IAutoMovieActionSynthesizer,
  ): IAutoMovieCompiledPerformance {
    // 1. fan each action to every actor that performs it, grouped by body region
    const byActor: Map<
      string,
      Map<AutoMovieBodyRegion, IAutoMovieRegionPlacement[]>
    > = new Map<string, Map<AutoMovieBodyRegion, IAutoMovieRegionPlacement[]>>();
    actions.forEach((action: IAutoMovieActionCall, index: number): void => {
      const actors: string[] =
        typeof action.actor === "string" ? [action.actor] : action.actor;
      for (const actor of actors) {
        const base: IAutoMovieMotion | null = synthesize(action, actor);
        if (base === null) continue; // no motion for this actor, skip

        // 2. repeat: concatenate the base cycle N times within the action's span
        const cycles: number =
          action.repeat !== undefined && action.repeat > 1 ? action.repeat : 1;
        const motion: IAutoMovieMotion =
          cycles > 1
            ? sequenceMotion(
                `${base.id}:x${cycles}`,
                Array.from({ length: cycles }, (): IAutoMovieMotion => base),
              )
            : base;

        const region: AutoMovieBodyRegion =
          AutoMovieEngineKinematics.actionRegion(action);
        const regions: Map<AutoMovieBodyRegion, IAutoMovieRegionPlacement[]> =
          byActor.get(actor) ??
          new Map<AutoMovieBodyRegion, IAutoMovieRegionPlacement[]>();
        const placements: IAutoMovieRegionPlacement[] = regions.get(region) ?? [];
        placements.push({ start: action.start, motion, action: index });
        regions.set(region, placements);
        byActor.set(actor, regions);
      }
    });

    // 3. Per actor, arrange non-overlapping placements into region lanes, then
    // layer every lane. Most regions need one lane. Content-disjoint actions may
    // overlap under the same broad region, though, and a second lane preserves
    // both instead of making arrangeMotion truncate one by timestamp.
    const performances: Record<string, IAutoMovieMotion> = {};
    const masked: IAutoMovieMaskedContent[] = [];
    for (const [actor, regions] of byActor) {
      const layered: boolean = regions.size > 1;
      const regionClips: IAutoMovieMotion[] = [...regions.entries()].flatMap(
        ([region, placements]: [
          AutoMovieBodyRegion,
          IAutoMovieRegionPlacement[],
        ]): IAutoMovieMotion[] => {
          const keepRoot: boolean = !layered || ROOT_REGIONS.has(region);
          const lanes: Array<ICompilePerformanceLane> = [];
          for (const placement of [...placements].sort(
            (
              a: IAutoMovieRegionPlacement,
              b: IAutoMovieRegionPlacement,
            ): number => a.start - b.start || a.action - b.action,
          )) {
            const trimmed: IAutoMovieMaskedChannels & {
              motion: IAutoMovieMotion;
            } = maskMotionToRegion(placement.motion, region, keepRoot);
            if (maskedAnything(trimmed))
              masked.push({
                action: placement.action,
                actor,
                region,
                bones: trimmed.bones,
                root: trimmed.root,
                expression: trimmed.expression,
              });
            const item: ICompilePerformanceItem = {
              start: placement.start,
              motion: trimmed.motion,
            };
            const lane: ICompilePerformanceLaneShape | undefined = lanes.find(
              (candidate: {
                end: number;
                placements: IAutoMoviePlacement[];
              }): boolean => candidate.end <= item.start + 1e-9,
            );
            if (lane === undefined)
              lanes.push({
                end: item.start + item.motion.duration,
                placements: [item],
              });
            else {
              lane.placements.push(item);
              lane.end = item.start + item.motion.duration;
            }
          }
          return lanes.map(
            (
              lane: { end: number; placements: IAutoMoviePlacement[] },
              index: number,
            ): IAutoMovieMotion =>
              arrangeMotion(
                `perform:${actor}:${region}:${index}`,
                lane.placements,
              ),
          );
        },
      );
      Object.defineProperty(performances, actor, {
        value: padRestLeadIn(
          regionClips.length === 1
            ? { ...regionClips[0]!, id: `perform:${actor}` }
            : layerClips(`perform:${actor}`, regionClips),
        ),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    // Action order first, then actor, so the report reads in the order the author
    // wrote the shot rather than in Map-insertion order.
    masked.sort(
      (a: IAutoMovieMaskedContent, b: IAutoMovieMaskedContent): number =>
        a.action - b.action ||
        AutoMovieEngineText.compareCodeUnits(a.actor, b.actor),
    );
    return { performances, masked };
  }

  /**
   * Resolve a staged node, literal point or complete group to world metres.
   * Node and point results alias their supplied vectors. A group returns a
   * fresh centroid with each named node or formation weighted once; an empty
   * group or any absent member returns null, so resolution never changes the
   * authored group.
   *
   * Relative goals and live bones need facing, camera or rig inputs and return
   * null here. Callers validate target shapes and finite coordinates first. A
   * group naming formations requires their world-point table too.
   *
   * @param target The admitted positional target or unsupported relative/live
   *   kind.
   * @param nodes Staged node and camera positions, read without mutation.
   * @param formations Compact formation positions, each one centroid member.
   * @returns The aliased node/point vector, a fresh group centroid, or null.
   */
  export function resolveTargetPoint(
    target: IAutoMovieActionTarget,
    nodes: ReadonlyMap<string, IAutoMovieVector3>,
    formations?: ReadonlyMap<string, IAutoMovieVector3>,
  ): IAutoMovieVector3 | null {
    if (target.kind === "node") return nodes.get(target.node) ?? null;
    if (target.kind === "point") return target.point;
    if (target.kind !== "group") return null;
    const mean: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let count: number = 0;
    function include(point: IAutoMovieVector3): void {
      ++count;
      const priorWeight: number = (count - 1) / count;
      mean.x = mean.x * priorWeight + point.x / count;
      mean.y = mean.y * priorWeight + point.y / count;
      mean.z = mean.z * priorWeight + point.z / count;
    }
    for (const id of target.nodes) {
      const point: IAutoMovieVector3 | undefined = nodes.get(id);
      if (point === undefined) return null;
      include(point);
    }
    for (const id of target.formations ?? []) {
      const point: IAutoMovieVector3 | undefined = formations?.get(id);
      if (point === undefined) return null;
      include(point);
    }
    return count === 0 ? null : mean;
  }

  /**
   * Build the staged positional-target table from camera translations followed
   * by node translations, in world metres. Node entries win an illegally
   * repeated camera/node id; values are borrowed from the scene and the map
   * belongs to the caller.
   */
  export function scenePlacements(
    scene: IAutoMovieScene,
  ): Map<string, IAutoMovieVector3> {
    return new Map<string, IAutoMovieVector3>([
      ...scene.cameras.map(
        (camera: IAutoMovieCamera): readonly [string, IAutoMovieVector3] =>
          [camera.id, camera.transform.translation] as const,
      ),
      ...scene.nodes.map(
        (node: IAutoMovieSceneNode): readonly [string, IAutoMovieVector3] =>
          [node.id, node.transform.translation] as const,
      ),
    ]);
  }

  /** The `admission` argument of `plantPerformShotStanceFeet`. */
  export interface IPlantPerformShotStanceFeetAdmission {
    /**
     * Shot duration in seconds. Support windows must begin within it, and
     * support boundaries after the clip end still check the held terminal root
     * up to it.
     */
    duration: number;

    /**
     * Collector for explicit-support violations: windows that begin after the
     * shot, opening plants off their admitted support and sampled roots off an
     * eligible footprint.
     */
    out: IAutoMovieViolationAppendSink;
  }

  /** The `selection` argument of `resolveMotionTakeAnchor`. */
  export interface IResolveMotionTakeAnchorSelection {
    /**
     * Seconds on the edited output clock, within `[0, runtime]`; outside that
     * range the resolution throws.
     */
    outputSeconds: number;

    /**
     * Zero-based sequence entry that must own the instant. Required inside a
     * transition overlap to choose the outgoing or incoming occurrence;
     * elsewhere it must match the selected entry or the resolution throws.
     */
    entry?: number;

    /**
     * Outgoing (`before`) or incoming (`after`) side, default `after`. `before`
     * needs a hard cut or the sequence end; `after` is refused at the sequence
     * end.
     */
    side?: IAutoMovieMotionTakeAnchor["side"];
  }

  /**
   * The `shotById` of the `props` argument of
   * `sequenceEditorialMarkerTimeline`.
   */
  export interface ISequenceEditorialMarkerTimelinePropsShotByIdEntry {
    /** Source shot whose duration and markers are projected. */
    shot: Pick<IAutoMovieShot, "duration" | "editorialMarkers">;
  }

  /** The `props` argument of `sequenceEditorialMarkerTimeline`. */
  export interface ISequenceEditorialMarkerTimelineProps {
    /** Playback entries of the prepared cut on the output clock. */
    timeline: Pick<
      IAutoMoviePreparePlaybackTimeline.IResult["timeline"],
      "entries"
    >;

    /** Prepared source shots keyed by shot id. */
    shotById: ReadonlyMap<
      string,
      ISequenceEditorialMarkerTimelinePropsShotByIdEntry
    >;
  }

  /*
   * Refuse one malformed field at its persisted address.
   */
  function invalid(path: string, expectation: string): never {
    throw new Error(`take-schema: ${path} ${expectation}`);
  }

  /*
   * Require a JSON record before reading its fields.
   */
  function object(value: unknown, path: string): Record<string, unknown> {
    if (
      value === null ||
      typeof value !== "object" ||
      (Object.getPrototypeOf(value) !== Object.prototype &&
        Object.getPrototypeOf(value) !== null)
    )
      invalid(path, "expected an object");
    return value as Record<string, unknown>;
  }

  /*
   * Check an exact set of fields before evaluating their relationships.
   */
  function properties(
    record: Record<string, unknown>,
    path: string,
    fields: readonly string[],
  ): void {
    for (const key of Object.keys(record))
      if (!fields.includes(key)) invalid(`${path}.${key}`, "unexpected property");
    for (const key of fields)
      if (!Object.hasOwn(record, key))
        invalid(`${path}.${key}`, "required property");
  }

  /*
   * Check a stable textual address without coercing or trimming it.
   */
  function identifier(value: unknown, path: string): string {
    if (typeof value !== "string" || value.trim() !== value)
      invalid(path, "expected a string without surrounding whitespace");
    return value;
  }

  /*
   * Check both persisted time coordinates in their own clocks.
   */
  function seconds(value: unknown, path: string): void {
    if (typeof value !== "number" || value < 0)
      invalid(path, "expected nonnegative seconds");
  }

  /*
   * Check one file identity and return its ledger key.
   */
  function file(value: unknown, path: string): string {
    const row: Record<string, unknown> = object(value, path);
    properties(row, path, ["path", "sha256"]);
    const address: string = identifier(row.path, `${path}.path`);
    if (typeof row.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(row.sha256))
      invalid(
        `${path}.sha256`,
        "expected a lowercase hexadecimal SHA-256 digest",
      );
    return address;
  }

  /*
   * Check one named provider and return its binding key.
   */
  function provider(value: unknown, path: string): string {
    const row: Record<string, unknown> = object(value, path);
    properties(row, path, ["id", "version"]);
    identifier(row.version, `${path}.version`);
    return identifier(row.id, `${path}.id`);
  }

  /*
   * Check one exact seed string and return its owner key.
   */
  function seed(value: unknown, path: string): string {
    const row: Record<string, unknown> = object(value, path);
    properties(row, path, ["id", "value"]);
    if (typeof row.value !== "string")
      invalid(`${path}.value`, "expected a string");
    return identifier(row.id, `${path}.id`);
  }

  /*
   * Check every ledger row, retaining each key once for duplicate checks.
   */
  function uniqueRows(
    value: unknown,
    path: string,
    read: (row: unknown, path: string) => string,
  ): Set<string> {
    if (!Array.isArray(value)) invalid(path, "expected an array");
    const keys: Set<string> = new Set();
    for (let index: number = 0; index < value.length; index++) {
      const address: string = `${path}[${index}]`;
      const key: string = read(value[index], address);
      if (keys.has(key)) invalid(address, `duplicates "${key}"`);
      keys.add(key);
    }
    return keys;
  }

  /*
   * The root displacement of a pose that carries none.
   */
  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /*
   * Read an admitted linear rotation key in glTF x/y/z/w order.
   */
  function keyQuaternion(
    track: IAutoMovieTrack,
    index: number,
  ): IAutoMovieQuaternion {
    const offset: number = index * 4;
    return {
      x: track.values[offset]!,
      y: track.values[offset + 1]!,
      z: track.values[offset + 2]!,
      w: track.values[offset + 3]!,
    };
  }

  /*
   * Read-only fallback when the object authority writes no scale channel.
   */
  const UNIT_SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

  /*
   * Farthest of the box's eight corners from the model origin.
   */
  function originRadius(extent: IOriginRadiusExtent): number {
    let radius: number = 0;
    for (const x of [extent.min.x, extent.max.x])
      for (const y of [extent.min.y, extent.max.y])
        for (const z of [extent.min.z, extent.max.z])
          radius = Math.max(radius, Math.hypot(x, y, z));
    return radius;
  }

  /*
   * Longest root-to-bone translation sum over the bones geometry rides.
   */
  function maximumRigReach(model: IAutoMovieModel): number {
    const skeleton: IAutoMovieModel["skeleton"] = model.skeleton;
    if (skeleton === null) return 0;
    const skeletonId: string = skeleton.id;
    type Bone = (typeof skeleton.bones)[number];
    const bones: Map<Bone["bone"], Bone> = new Map(
      skeleton.bones.map((bone: Bone): [Bone["bone"], Bone] => [bone.bone, bone]),
    );
    const reaches: Map<Bone["bone"], number> = new Map();
    function resolve(name: Bone["bone"]): number {
      const cached: number | undefined = reaches.get(name);
      if (cached !== undefined) return cached;
      const bone: Bone = bones.get(name)!;
      const step: number = Math.hypot(
        bone.rest.translation.x,
        bone.rest.translation.y,
        bone.rest.translation.z,
      );
      const reach: number =
        step + (bone.parent === null ? 0 : resolve(bone.parent));
      if (overflowsBinary64(step) || overflowsBinary64(reach))
        throw new Error(
          `camera clearance rig "${skeletonId}" chain to bone "${name}" overflows`,
        );
      reaches.set(name, reach);
      return reach;
    }
    let reach: number = 0;
    for (const part of model.parts) {
      if (part.attachedBone !== null)
        reach = Math.max(reach, resolve(part.attachedBone));
      else if (part.geometry.type === "mesh" && part.geometry.mesh.skin !== null)
        for (const joint of part.geometry.mesh.skin.joints)
          reach = Math.max(reach, resolve(joint));
    }
    return reach;
  }

  interface IOriginRadiusExtent {
    min: IAutoMovieVector3;
    max: IAutoMovieVector3;
  }

  /*
   * One motion sequence whose key boundaries refine the fixed clock.
   */
  interface ISequence {
    /*
     * Sequence length in seconds; one loop cycle when it loops.
     */
    duration: number;

    /*
     * Whether the sequence repeats from its start after `duration`.
     */
    loop: boolean;

    /*
     * Key times in sequence-local seconds, in any order.
     */
    times: readonly number[];
  }

  /*
   * Every key time of every track of one clip.
   */
  function clipSequence(clip: IAutoMovieClip): ISequence {
    return {
      duration: clip.duration,
      loop: clip.loop,
      times: clip.tracks.flatMap(
        (track: IAutoMovieTrack): number[] => track.times,
      ),
    };
  }

  /*
   * Refuse a clip whose interpolation or loop seam escapes its endpoint bound.
   */
  function assertClipBoundable(
    clip: IAutoMovieClip,
    rotationMatters: boolean,
    seam: string,
  ): void {
    if (
      clip.tracks.some(
        (track: IAutoMovieTrack): boolean =>
          track.interpolation === "cubicspline",
      )
    )
      throw new Error(
        `camera clearance cannot conservatively bound clip "${clip.id}" with cubicspline interpolation; use linear or step interpolation`,
      );
    if (!clipLoopIsClosed(clip, rotationMatters))
      throw new Error(
        `camera clearance cannot conservatively bound clip "${clip.id}" across an open loop seam; close ${seam}`,
      );
  }

  /*
   * Add every key boundary inside the shot, repeating a looping sequence.
   */
  function addSequenceBoundaries(
    result: Set<number>,
    shotDuration: number,
    sequence: ISequence,
  ): void {
    if (sequence.duration <= 0)
      throw new Error(
        "camera clearance cannot sample a motion sequence without a positive duration",
      );
    const cycles: number = sequence.loop
      ? Math.ceil(shotDuration / sequence.duration)
      : 1;
    if (cycles < 0)
      throw new Error(
        "camera clearance cannot enumerate a motion sequence whose cycle count is not a non-negative safe integer",
      );
    for (let cycle: number = 0; cycle < cycles; cycle++)
      for (const time of sequence.times) {
        const absolute: number = cycle * sequence.duration + time;
        if (absolute > 0 && absolute < shotDuration) result.add(absolute);
      }
  }

  /*
   * Whether two component vectors are exactly identical.
   */
  function sameComponents(
    left: readonly number[],
    right: readonly number[],
  ): boolean {
    return (
      left.length === right.length &&
      left.every(
        (component: number, index: number): boolean => component === right[index],
      )
    );
  }

  /*
   * Largest absolute component of a scale, the factor a sphere grows by.
   */
  function maximumScale(scale: IMaximumScale): number {
    return Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z));
  }

  /*
   * Whether a looping actor returns its root translation and radius to the seam.
   */
  function actorLoopIsClosed(motion: IAutoMovieMotion): boolean {
    if (!motion.loop) return true;
    const first:
      | IAutoMovieMotion["keyframes"][number]["pose"]["root"]
      | undefined = motion.keyframes[0]?.pose.root;
    const last:
      | IAutoMovieMotion["keyframes"][number]["pose"]["root"]
      | undefined = motion.keyframes[motion.keyframes.length - 1]?.pose.root;
    if (first === undefined || last === undefined) return false;
    if (first === null || last === null) return first === last;
    return (
      sameComponents(
        [first.translation.x, first.translation.y, first.translation.z],
        [last.translation.x, last.translation.y, last.translation.z],
      ) && maximumScale(first.scale) === maximumScale(last.scale)
    );
  }

  /*
   * Whether every node channel the bound reads returns to its loop seam.
   */
  function clipLoopIsClosed(
    clip: IAutoMovieClip,
    rotationMatters: boolean,
  ): boolean {
    if (!clip.loop) return true;
    return clip.tracks.every((track: IAutoMovieTrack): boolean => {
      if (
        track.channel.kind !== "node" ||
        (track.channel.path === "rotation" && !rotationMatters)
      )
        return true;
      const width: number = track.values.length / track.times.length;
      if (width <= 0) return false;
      const first: number[] = track.values.slice(0, width);
      const last: number[] = track.values.slice(track.values.length - width);
      if (track.channel.path !== "rotation") return sameComponents(first, last);
      return (
        sameComponents(first, last) ||
        sameComponents(
          first,
          last.map((component: number): number => -component),
        )
      );
    });
  }

  interface IMaximumScale {
    x: number;
    y: number;
    z: number;
  }

  /*
   * Euclid's greatest common divisor of two positive integers.
   */
  function greatestCommonDivisor(left: number, right: number): number {
    let a: number = left;
    let b: number = right;
    while (b !== 0) [a, b] = [b, a % b];
    return a;
  }

  /*
   * Whether the incoming entry hard-cuts into the same shot at the source second
   * where the outgoing one stopped.
   */
  function resumesShot(
    shots: readonly IAutoMovieSequenceEntry[],
    outgoing: IAutoMoviePlaybackEntry,
    incoming: IAutoMoviePlaybackEntry,
  ): boolean {
    if (incoming.entry !== outgoing.entry + 1 || incoming.shot !== outgoing.shot)
      return false;
    const left: IAutoMovieSequenceEntry = shots[outgoing.entry]!;
    const right: IAutoMovieSequenceEntry = shots[incoming.entry]!;
    if (right.transition !== null || right.trim === null) return false;
    const end: number =
      left.exactSourceEnd ??
      (left.trim === null
        ? outgoing.offset + outgoing.played * (outgoing.playbackRate ?? 1)
        : left.trim.start + left.trim.duration);
    return end === right.trim.start;
  }

  /*
   * The three axes a box corner is chosen on.
   */
  const AXES: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];

  /*
   * World up: the horizon a camera keeps level.
   */
  const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  /*
   * A whip pan snaps to its new aim in this many seconds.
   */
  const WHIP_SECONDS: number = 0.2;

  /*
   * An orbit sweeps this many degrees about world up over its span.
   */
  const ORBIT_DEGREES: number = 45;

  /*
   * A push-in starts at this multiple of the framed distance.
   */
  const PUSH_IN_FROM: number = 1.25;

  /*
   * A push-in ends at this multiple of the framed distance.
   */
  const PUSH_IN_TO: number = 0.8;

  /*
   * A truck crosses this multiple of the framed distance toward screen-left.
   */
  const TRUCK_DISTANCE: number = 1;

  /*
   * Frame rate the moving paths are keyed at when the caller states no delivery
   * rate: 24 frames per second, the theatrical sound-film rate.
   */
  const FALLBACK_FRAME_RATE: IAutoMovieProductionFrameRate = {
    numerator: 24,
    denominator: 1,
  };

  /*
   * Seconds within which two key times are the same instant.
   */
  const SAME_INSTANT: number = 1e-9;

  /*
   * Seconds before an entry's start at which a step keeps the reached pose: far
   * above SAME_INSTANT and far below any delivery frame interval, so the
   * frame before the start still shows the reached pose and the frame at the
   * start shows the new one.
   */
  const STEP_SECONDS: number = 1e-6;

  /*
   * One camera key: shot-local seconds, world position and world rotation.
   */
  interface IKey {
    /*
     * Shot-local seconds.
     */
    t: number;

    /*
     * World position in metres.
     */
    pos: IAutoMovieVector3;

    /*
     * World rotation.
     */
    rot: IAutoMovieQuaternion;
  }

  /*
   * Whether a key already holds a pose: positions within 1e-9 m and rotations
   * within 1e-12 of the same orientation, either quaternion sign.
   */
  function samePose(
    key: IKey,
    pos: IAutoMovieVector3,
    rot: IAutoMovieQuaternion,
  ): boolean {
    const dot: number =
      key.rot.x * rot.x +
      key.rot.y * rot.y +
      key.rot.z * rot.z +
      key.rot.w * rot.w;
    return (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(key.pos, pos),
      ) < 1e-9 && Math.abs(dot) > 1 - 1e-12
    );
  }

  /*
   * Key times of one moving span: its start, every delivery frame strictly inside
   * it, and its end, in shot-local seconds.
   *
   * Frame `k` sits at `k × denominator / numerator`, the expression the render
   * frame sampler uses, so a delivered frame reads a key rather than a chord
   * between two. A frame within 1e-9 s of either end is left to that end. A zero
   * span gives its start alone. Throws when the first or last frame index is not
   * a safe integer, because the enumeration could then not progress.
   */
  function frameKeyTimes(
    t0: number,
    t1: number,
    rate: IAutoMovieProductionFrameRate,
  ): number[] {
    const times: number[] = [t0];
    if (t1 <= t0) return times;
    const first: number = Math.floor((t0 * rate.numerator) / rate.denominator);
    const last: number = Math.ceil((t1 * rate.numerator) / rate.denominator);
    for (let k: number = first; k <= last; ++k) {
      const t: number = (k * rate.denominator) / rate.numerator;
      if (t > t0 + SAME_INSTANT && t < t1 - SAME_INSTANT) times.push(t);
    }
    times.push(t1);
    return times;
  }

  interface ICompileCameraMovePrevious {
    t0: number;
    t1: number;
    framing: IAutoMovieCameraFrameEntry["action"]["framing"];
  }

  /*
   * The default fall the launch solves against: standard gravity, world −Y.
   */

  /*
   * Below this landing speed in m/s the incoming direction is undefined.
   */
  const STILL_SPEED: number = 1e-9;

  function firstActor(action: IAutoMovieLaunchAction): string | null {
    return typeof action.actor === "string"
      ? action.actor
      : (action.actor[0] ?? null);
  }

  /*
   * The exact delivery rate, or undefined when no `fps` is stated or it is
   * refused.
   */
  function deliveryFrameRate(
    context: IAutoMovieEnginePerformShotGateContext,
    format: IAutoMovieCompilePerformShotCameras.IProps["frameFormat"],
  ): IAutoMovieProductionFrameRate | undefined {
    if (format?.fps === undefined) return undefined;
    try {
      return resolveProductionFrameRate({
        fps: format.fps,
        frameRate: format.frameRate,
      });
    } catch (error) {
      context.out.push(
        "range",
        "$input.frameFormat.fps",
        error instanceof Error ? error.message : String(error),
        format.fps,
      );
      return undefined;
    }
  }

  /*
   * Where a launch's target is over time, or undefined for a static aim.
   */
  function leadOf(
    context: IAutoMovieEnginePerformShotGateContext,
    plan: IAutoMovieEnginePerformShotActionPlan,
    job: IAutoMoviePerformShotLaunchJob,
    synthesize: IAutoMovieActionSynthesizer,
    rotations: ReadonlyMap<string, IAutoMovieQuaternion>,
  ): ((seconds: number) => IAutoMovieVector3) | undefined {
    const targetAt: IAutoMovieEnginePerformShotGateContext["targetAt"] =
      context.targetAt;
    if (job.action.at.kind === "bone" && targetAt !== undefined)
      return (seconds: number): IAutoMovieVector3 =>
        targetAt(job.action.at, seconds) ?? job.target;
    const node: string | null = job.targetNode;
    if (node === null) return undefined;
    const own: IAutoMovieActionCall[] = plan.stageActions.filter(
      (action: IAutoMovieActionCall): boolean =>
        performShotActors(action).includes(node),
    );
    if (
      !own.some(
        (action: IAutoMovieActionCall): boolean => action.verb === "locomote",
      )
    )
      return undefined;
    return animatedBaseAt(
      context.nodePositions.get(node)!,
      rotations.get(node)!,
      compilePerformance(own, synthesize).performances[node]!,
    );
  }

  /*
   * Model-local forward axis of an emitter's contact frame.
   */
  const EMITTER_FORWARD: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  /*
   * The spotlight model projects along its local negative Z.
   */
  const SPOT_FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

  /*
   * Overlay the canonical started object channels independently on staged TRS.
   */
  function practicalPropWorld(
    prop: IAutoMovieCompilePracticalLightMotion["prop"],
    clips: readonly IAutoMovieClip[],
    time: number,
  ): IAutoMovieTransform {
    if (clips.length === 0) return prop.transform;
    const sampled: Map<string, IAutoMovieSampledChannel> = AutoMovieEngineSequence.sampleClipSequence(
      clips,
      time,
    );
    function read(path: IAutoMovieNodeChannel["path"]): number[] | undefined {
      return sampled.get(AutoMovieEngineResolve.channelKey({ kind: "node", node: prop.id, path }))
        ?.value;
    }
    const translation: number[] | undefined = read("translation");
    const rotation: number[] | undefined = read("rotation");
    const scale: number[] | undefined = read("scale");
    return {
      translation:
        translation === undefined
          ? prop.transform.translation
          : { x: translation[0]!, y: translation[1]!, z: translation[2]! },
      rotation:
        rotation === undefined
          ? prop.transform.rotation
          : {
              x: rotation[0]!,
              y: rotation[1]!,
              z: rotation[2]!,
              w: rotation[3]!,
            },
      scale:
        scale === undefined
          ? prop.transform.scale
          : { x: scale[0]!, y: scale[1]!, z: scale[2]! },
    };
  }

  /*
   * Build a standard pointer track using the same property widths as admission.
   */
  function practicalTrack(
    light: string,
    property: AutoMovieLightProperty,
    times: readonly number[],
    values: number[],
    interpolation: IAutoMovieTrack["interpolation"],
  ): IAutoMovieTrack {
    return {
      channel: {
        kind: "pointer",
        pointer: AutoMovieEngineResolve.formatLightPointer(light, property),
        valueType: AutoMovieEngineLightChannelProperties[property].valueType,
      },
      times: [...times],
      values,
      interpolation,
    };
  }

  interface IComputeModelRestExtentYExtent {
    min: IAutoMovieVector3;
    max: IAutoMovieVector3;
  }

  /*
   * Axis-aligned volumes a connector's route sweeps at its usable size.
   */
  function connectorCorridors(
    connector: IAutoMovieBuiltConnector,
  ): IAutoMoviePropBox[] {
    const route: readonly IAutoMovieVector3[] = connector.route;
    const cumulative: number[] = [0];
    for (let index: number = 0; index + 1 < route.length; ++index) {
      const from: IAutoMovieVector3 = route[index]!;
      const to: IAutoMovieVector3 = route[index + 1]!;
      cumulative.push(
        cumulative[index]! +
          Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z),
      );
    }
    const total: number = cumulative[cumulative.length - 1]!;
    // Whether a section is stated is a property of the record alone, so one probe
    // settles it for every station read below.
    if (total <= 0 || AutoMovieEngineBuiltEnvironment.connectorSection(connector, 0) === null) return [];
    const stations: readonly IAutoMovieConnectorSection[] =
      connector.sections ?? [];
    const boxes: IAutoMoviePropBox[] = [];
    for (let index: number = 0; index + 1 < route.length; ++index) {
      const from: IAutoMovieVector3 = route[index]!;
      const to: IAutoMovieVector3 = route[index + 1]!;
      const start: number = cumulative[index]! / total;
      const end: number = cumulative[index + 1]! / total;
      let half: number = -Infinity;
      let clearHeight: number = -Infinity;
      for (const at of [
        start,
        end,
        ...stations
          .filter(
            (station: IAutoMovieConnectorSection): boolean =>
              station.at > start && station.at < end,
          )
          .map((station: IAutoMovieConnectorSection): number => station.at),
      ]) {
        const section: IAutoMovieConnectorSectionAt = AutoMovieEngineBuiltEnvironment.connectorSection(
          connector,
          at,
        )!;
        half = Math.max(half, section.width / 2);
        clearHeight = Math.max(clearHeight, section.clearHeight);
      }
      boxes.push({
        min: {
          x: Math.min(from.x, to.x) - half,
          y: Math.min(from.y, to.y),
          z: Math.min(from.z, to.z) - half,
        },
        max: {
          x: Math.max(from.x, to.x) + half,
          y: Math.max(from.y, to.y) + clearHeight,
          z: Math.max(from.z, to.z) + half,
        },
      });
    }
    return boxes;
  }

  interface ICreatePropPassageBlockerPassage {
    kind: "opening" | "connector";
    id: string;
    bounds: readonly IAutoMoviePropBox[];
  }

  /*
   * Rotation of a placement whose orientation is never read.
   */
  const IDENTITY_ROTATION: IAutoMovieTransform["rotation"] = {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };

  /*
   * Scale of a placement whose size is never read, and of a pose root.
   */
  const IDENTITY_SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

  /*
   * Index records by key, keeping the first record of a repeated key.
   */
  function indexFirst<T>(
    records: readonly T[],
    key: (record: T) => string,
  ): Map<string, T> {
    const index: Map<string, T> = new Map();
    for (const record of records) {
      const id: string = key(record);
      if (index.has(id) === false) index.set(id, record);
    }
    return index;
  }

  interface ICreateShotContractSubjectReaderMemberExtentsEntry {
    min: number;
    max: number;
  }

  interface ICreateShotContractSubjectReaderMemberExtentResult {
    min: number;
    max: number;
  }

  interface ICreateShotContractSubjectReaderCached {
    min: number;
    max: number;
  }

  interface ICreateShotContractSubjectReaderExtent {
    min: number;
    max: number;
  }

  /*
   * A built shot with the index it was first supplied at.
   */
  interface IBuiltShot {
    /*
     * The first shot supplied under the id.
     */
    shot: IAutoMovieShot;

    /*
     * Its index in `shots`, for duplicate and duration reports.
     */
    index: number;
  }

  /*
   * A requirement for one exact event on one play of a shot in the cut.
   */
  type RequiredEvent = NonNullable<IAutoMovieEditPlan["requiredEvents"]>[number];

  /*
   * One addressed event's measurement, with why it has no story time.
   */
  interface IStorySyncEntry {
    /*
     * The event as reported in the outcome.
     */
    point: IAutoMovieStorySyncPoint;

    /*
     * Why the event has no story time, or null when it has one.
     */
    reason: string | null;
  }

  /*
   * The story second of a local second under a pin, or null where its product or
   * sum overflows binary64.
   */
  function pinned(
    pin: IAutoMovieShotStoryTime,
    localSeconds: number,
  ): number | null {
    const scaled: number = localSeconds * (pin.rate ?? 1);
    if (overflowsBinary64(scaled)) return null;
    const story: number = pin.originSeconds + scaled;
    return overflowsBinary64(story) ? null : story;
  }

  /*
   * The scalar a predicate compares; throws when a reference does not resolve.
   */
  function measure(
    reader: IAutoMovieShotContractSubjectReader,
    predicate: IAutoMovieShotPredicate,
    time: number,
  ): number {
    if (predicate.kind === "position")
      return reader.spatialAt(predicate.subject, time)[predicate.axis];
    if (predicate.kind === "distance") {
      const from: IAutoMovieVector3 = reader.spatialAt(predicate.from, time);
      const to: IAutoMovieVector3 = reader.spatialAt(predicate.to, time);
      return Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z);
    }
    const node: IAutoMovieSceneNode | undefined = reader.node(predicate.actor);
    if (node === undefined)
      throw new Error(`node "${predicate.actor}" is absent`);
    const rig: IAutoMovieSkeleton | null = reader.skeleton(node);
    if (
      rig === null ||
      rig.bones.some(
        (bone: IAutoMovieSkeleton["bones"][number]): boolean =>
          bone.bone === predicate.bone,
      ) === false
    )
      throw new Error(
        `node "${predicate.actor}" has no bone "${predicate.bone}"`,
      );
    const pose: IAutoMoviePose = reader.poseAt(node, time);
    const joint: IAutoMoviePose["joints"][number] | undefined = pose.joints.find(
      (item: IAutoMoviePose["joints"][number]): boolean =>
        item.bone === predicate.bone,
    );
    return joint?.[predicate.axis] ?? 0;
  }

  /*
   * The builder-sealed ingest closure of an imported appearance.
   */
  type IImportedClosure = NonNullable<IAutoMovieModel["imported"]>;

  /*
   * One sealed asset path and digest of an imported appearance.
   */
  type IImportedAsset = IImportedClosure["assets"][number];

  /*
   * One sealed LOD level of an imported appearance.
   */
  type IImportedLod = IImportedClosure["lod"][number];

  /*
   * An articulation node with the index it was first declared at.
   */
  interface IDeclaredNode {
    /*
     * The first declaration of the node id.
     */
    node: IAutoMovieNode;

    /*
     * Its index in `articulation.nodes`, for duplicate and cycle reports.
     */
    index: number;
  }

  /*
   * The escape hatch to an external asset, opened exactly as far as the record
   * can be checked.
   *
   * A prop that names a registration is drawing somebody else's bytes, and the
   * one thing that must not travel with them is meaning: the appearance is
   * imported, while the volume the engine measures, the body it weighs, the
   * affordances it rests things on and the articulation it drives all stay
   * authored on this spec. So this gate never asks whether the mesh is a chair.
   * It asks whether the reference is a reference at all, whether the media is the
   * kind a prop can be, and whether the sealed closure is internally coherent,
   * which is every question about imported bytes that can be settled without the
   * bytes.
   *
   * The media test is `gltf-static-v1`, the same profile general instancing
   * accepts, because the other two profiles are rigged humans: a skinned or VRM
   * appearance is a performer, and a performer is `forgeCast`'s subject, not a
   * thing that can be stacked on a table. `forgeProp` already refuses a prop
   * carrying a skeleton for that reason; an imported humanoid whose skeleton
   * lives in the file rather than the record would otherwise walk straight past
   * it.
   *
   * Whether the reference resolves and whether each digest matches bytes on disk
   * remain the builder's responsibility. The engine holds neither the
   * production's model registry nor its files, while the builder holds both.
   */
  function gateImportedAppearance(
    model: IAutoMovieModel,
    modelRef: string,
    out: IAutoMovieViolationCollector,
  ): void {
    const path: string = "$input.model";
    if (model.origin !== "imported")
      out.push(
        "type",
        `${path}.origin`,
        `a prop citing modelRef "${modelRef}" draws imported bytes, so its origin must be "imported", but was "${model.origin}"`,
        model.origin,
      );
    if (model.asset === null)
      out.push(
        "type",
        `${path}.asset`,
        "an imported prop must name the binary payload its appearance is drawn from",
        model.asset,
      );

    const imported: IImportedClosure | undefined = model.imported;
    if (imported === undefined) {
      out.push(
        "type",
        `${path}.imported`,
        `modelRef "${modelRef}" carries no builder-sealed ingest closure, so the appearance references no bytes at all`,
        imported,
      );
      return;
    }

    const ledger: Map<string, string> = new Map();
    imported.assets.forEach((entry: IImportedAsset, index: number): void => {
      const ap: string = `${path}.imported.assets[${index}]`;
      const known: boolean = ledger.has(entry.path);
      if (entry.path.trim().length === 0)
        out.push(
          "type",
          `${ap}.path`,
          "a sealed asset path must be a non-empty project-relative path",
          entry.path,
        );
      else if (known)
        out.push(
          "type",
          `${ap}.path`,
          `sealed asset path "${entry.path}" is declared twice; one path carries one digest`,
          entry.path,
        );
      // The first entry wins, so a path sealed twice is reported once above
      // rather than turning every later reader of it into a second complaint.
      if (!known) ledger.set(entry.path, entry.digest);
      if (!AutoMovieEngineSha256DigestPattern.test(entry.digest))
        out.push(
          "type",
          `${ap}.digest`,
          `a sealed digest must be "sha256:" followed by 64 lowercase hexadecimal digits, but was "${entry.digest}"`,
          entry.digest,
        );
    });

    if (imported.profile !== "gltf-static-v1")
      out.push(
        "type",
        `${path}.imported.profile`,
        `a prop's imported appearance must be rigid "gltf-static-v1" geometry, but was "${imported.profile}": a humanoid appearance is a performer and goes through forgeCast`,
        imported.profile,
      );
    if (imported.humanoidBones.length > 0)
      out.push(
        "type",
        `${path}.imported.humanoidBones`,
        `a rigid prop's appearance maps no humanoid bones, but ${imported.humanoidBones.length} were sealed`,
        imported.humanoidBones.length,
      );

    const levels: Set<string> = new Set();
    imported.lod.forEach((entry: IImportedLod, index: number): void => {
      const lp: string = `${path}.imported.lod[${index}]`;
      if (levels.has(entry.level))
        out.push(
          "type",
          `${lp}.level`,
          `LOD level "${entry.level}" is declared twice; one level is one set of bytes`,
          entry.level,
        );
      levels.add(entry.level);
      if (entry.profile !== imported.profile)
        out.push(
          "type",
          `${lp}.profile`,
          `LOD "${entry.level}" was ingested as "${entry.profile}" while the appearance is "${imported.profile}"; every level of one appearance shares its profile`,
          entry.profile,
        );
      if (entry.humanoidBones.length > 0)
        out.push(
          "type",
          `${lp}.humanoidBones`,
          `a rigid prop's LOD "${entry.level}" maps no humanoid bones, but ${entry.humanoidBones.length} were sealed`,
          entry.humanoidBones.length,
        );
      const wellFormed: boolean = AutoMovieEngineSha256DigestPattern.test(entry.digest);
      if (!wellFormed)
        out.push(
          "type",
          `${lp}.digest`,
          `a sealed digest must be "sha256:" followed by 64 lowercase hexadecimal digits, but was "${entry.digest}"`,
          entry.digest,
        );
      const sealed: string | undefined = ledger.get(entry.asset);
      if (sealed === undefined)
        out.push(
          "type",
          `${lp}.asset`,
          `LOD "${entry.level}" binds "${entry.asset}", which the sealed byte ledger does not cover`,
          entry.asset,
        );
      // A malformed digest is already reported, and comparing it against the
      // ledger would answer for that same fault a second time under another name.
      else if (wellFormed && sealed !== entry.digest)
        out.push(
          "type",
          `${lp}.digest`,
          `LOD "${entry.level}" reads "${entry.asset}" at ${entry.digest} while the sealed ledger carries ${sealed} for that path; one path is one set of bytes`,
          entry.digest,
        );
    });

    const hero: IImportedLod | undefined = imported.lod.find(
      (entry: IImportedLod): boolean => entry.level === "hero",
    );
    if (hero === undefined)
      out.push(
        "type",
        `${path}.imported.lod`,
        "an imported appearance needs a hero LOD: the level the prop's own asset binds",
        imported.lod.map((entry: IImportedLod): string => entry.level),
      );
    else if (model.asset !== null && hero.asset !== model.asset)
      out.push(
        "type",
        `${path}.imported.lod`,
        `the hero LOD binds "${hero.asset}" while the prop draws "${model.asset}"; one appearance is one set of bytes`,
        hero.asset,
      );
  }

  /*
   * Gate the prop's declared joints, and what each of them carries.
   *
   * The model is here for the `mesh` payload. An articulation node is an
   * IAutoMovieNode, so it can name the piece of the prop that rides it,
   * and that reference is the whole of how a declared joint becomes a part that
   * visibly moves: without it a hinge turns an empty frame while the leaf stands
   * still, which is a shot that validates clean and shows nothing. The reference
   * resolves inside this prop's own model, because a prop's moving part is a part
   * of the prop; two joints may not claim the same part, since a part rides one
   * frame.
   */
  function gateArticulation(
    articulation: IAutoMoviePropArticulation,
    model: IAutoMovieModel,
    out: IAutoMovieViolationCollector,
  ): void {
    const path: string = "$input.articulation";
    const parts: Set<string> = new Set(
      model.parts.map((part: IAutoMovieModelPart): string => part.id),
    );
    const claimed: Map<string, number> = new Map();
    articulation.nodes.forEach((node: IAutoMovieNode, i: number): void => {
      if (node.mesh === null) return;
      const np: string = `${path}.nodes[${i}].mesh`;
      if (!parts.has(node.mesh)) {
        out.push(
          "type",
          np,
          `articulation node "${node.id}" drives mesh "${node.mesh}", which is not a part of this prop's model`,
          node.mesh,
        );
        return;
      }
      const first: number | undefined = claimed.get(node.mesh);
      if (first !== undefined)
        out.push(
          "type",
          np,
          `part "${node.mesh}" is already driven by ${path}.nodes[${first}]; a part rides one joint`,
          node.mesh,
        );
      else claimed.set(node.mesh, i);
    });
    if (articulation.nodes.length === 0)
      out.push(
        "type",
        `${path}.nodes`,
        "an articulation needs at least one joint node",
        articulation.nodes,
      );

    const byId: Map<string, IDeclaredNode> = new Map();
    articulation.nodes.forEach((node: IAutoMovieNode, i: number): void => {
      const np: string = `${path}.nodes[${i}]`;
      const existing: IDeclaredNode | undefined = byId.get(node.id);
      if (existing !== undefined) {
        out.push(
          "type",
          `${np}.id`,
          `articulation node id "${node.id}" is duplicated; first declared at ${path}.nodes[${existing.index}].id`,
          node.id,
        );
        return;
      }
      byId.set(node.id, { node, index: i });
    });

    articulation.nodes.forEach((node: IAutoMovieNode, i: number): void => {
      if (node.parent !== null && !byId.has(node.parent))
        out.push(
          "type",
          `${path}.nodes[${i}].parent`,
          `parent "${node.parent}" is not a declared articulation node`,
          node.parent,
        );
    });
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
          `${path}.nodes[${entry.index}].parent`,
          `articulation parent chain of "${id}" is cyclic at "${repeated}"`,
          repeated,
        );
    }

    const profile: IAutoMoviePropArticulation["profile"] = articulation.profile;
    const binding: IAutoMoviePropArticulation["binding"] = articulation.binding;
    if (binding.profile !== profile.id)
      out.push(
        "type",
        `${path}.binding.profile`,
        `binding targets profile "${binding.profile}" but the declared profile is "${profile.id}"`,
        binding.profile,
      );

    for (const [key, mapped] of Object.entries(binding.boneMap)) {
      const bp: string = `${path}.binding.boneMap["${key}"]`;
      if (!byId.has(mapped))
        out.push(
          "type",
          bp,
          `boneMap maps "${key}" to "${mapped}", which is not a declared articulation node`,
          mapped,
        );
    }

    for (const key of AutoMovieEngineResolve.profileSemanticKeys(profile))
      if (
        !Object.hasOwn(binding.boneMap, key) ||
        binding.boneMap[key] === undefined
      )
        out.push(
          "type",
          `${path}.binding.boneMap`,
          `profile "${profile.id}" references "${key}" but the binding does not map it`,
          key,
        );
  }

  interface IFormationMemberExtent {
    min: number;
    max: number;
  }

  /*
   * Check an action's actor field and that every actor is staged.
   */
  function gateActors(
    context: IAutoMovieEnginePerformShotGateContext,
    action: IAutoMovieActionCall,
    actors: readonly string[],
    path: string,
  ): void {
    if (typeof action.actor !== "string") {
      if (action.actor.length === 0)
        context.out.push(
          "type",
          `${path}.actor`,
          "an action actor list must name at least one staged scene node or camera",
          action.actor,
        );
      const seen: Set<string> = new Set();
      action.actor.forEach((actor: string, slot: number): void => {
        if (seen.has(actor))
          context.out.push(
            "type",
            `${path}.actor[${slot}]`,
            `actor "${describeInvalidValue(actor)}" is duplicated in this action's actor list`,
            actor,
          );
        seen.add(actor);
      });
    }
    for (const actor of actors) {
      const isNode: boolean = context.nodeIds.has(actor);
      const isCamera: boolean = context.cameraIds.has(actor);
      if (!isNode && !isCamera)
        context.out.push(
          "type",
          `${path}.actor`,
          `actor "${describeInvalidValue(actor)}" must be a staged scene node or camera`,
          actor,
        );
      else if (action.verb !== "frame" && isCamera)
        context.out.push(
          "type",
          `${path}.actor`,
          `${AutoMovieEngineText.withArticle(action.verb)} action's actor must be a staged scene node, but "${describeInvalidValue(actor)}" is a camera`,
          actor,
        );
    }
  }

  /*
   * Check an action's start, duration, span and repeat against the shot.
   */
  function gateTiming(
    context: IAutoMovieEnginePerformShotGateContext,
    action: IAutoMovieActionCall,
    path: string,
  ): void {
    const duration: number = context.performance.duration;
    if (action.start < 0 || action.start > duration)
      context.out.push(
        "range",
        `${path}.start`,
        `action start must be within [0, ${duration}] (the shot), but was ${describeInvalidValue(action.start)}`,
        action.start,
      );
    if (action.duration === "auto") {
      // An "auto" duration fills to the shot end, so an action starting exactly
      // there has no span, and a zero-span coupling bakes duplicate key times
      // that throw when sampled. A later start is already a start violation.
      if (action.start === duration)
        context.out.push(
          "range",
          `${path}.duration`,
          `an "auto" duration leaves no span when the action starts at the shot end (${duration}s), start earlier`,
          action.duration,
        );
    } else {
      if (action.duration <= 0)
        context.out.push(
          "range",
          `${path}.duration`,
          `action duration must be > 0 seconds or "auto", but was ${describeInvalidValue(action.duration)}`,
          action.duration,
        );
      if (action.start + action.duration > duration)
        context.out.push(
          "range",
          `${path}.duration`,
          `action span [${describeInvalidValue(action.start)}, ${action.start + action.duration}] must lie inside the shot [0, ${duration}]`,
          action.duration,
        );
    }
    if (action.repeat !== undefined && action.repeat < 1)
      context.out.push(
        "range",
        `${path}.repeat`,
        `action repeat must be a positive integer when present, but was ${describeInvalidValue(action.repeat)}`,
        action.repeat,
      );
  }

  /*
   * Gate the blocking's coverage intents against the elected live camera.
   */
  function gateCoverage(
    context: IAutoMovieEnginePerformShotGateContext,
    liveCamera: string | null,
    coverage: readonly IAutoMovieBlockingCoverage[],
  ): IAutoMoviePerformShotCoverageJob[] {
    const jobs: IAutoMoviePerformShotCoverageJob[] = [];
    const covered: Map<string, number> = new Map();
    coverage.forEach(
      (intent: IAutoMovieBlockingCoverage, index: number): void => {
        const path: string = `$blocking.coverage[${index}]`;
        const camera: IAutoMovieCamera | undefined =
          context.staged.scene.cameras.find(
            (candidate: IAutoMovieCamera): boolean =>
              candidate.id === intent.camera,
          );
        if (camera === undefined)
          context.out.push(
            "type",
            `${path}.camera`,
            `a coverage camera must be a staged camera, but "${describeInvalidValue(intent.camera)}" is not`,
            intent.camera,
          );
        else if (intent.camera === liveCamera)
          context.out.push(
            "type",
            `${path}.camera`,
            `coverage plays ANOTHER angle of the beat, but "${describeInvalidValue(intent.camera)}" is already this shot's live camera`,
            intent.camera,
          );
        const first: number | undefined = covered.get(intent.camera);
        if (first !== undefined)
          context.out.push(
            "type",
            `${path}.camera`,
            `coverage camera id "${describeInvalidValue(intent.camera)}" is duplicated; first declared at $blocking.coverage[${first}].camera`,
            intent.camera,
          );
        else covered.set(intent.camera, index);
        const usable: IGateCoverageUsable = validatePerformShotFraming(
          context.out,
          path,
          intent.framing,
          intent.move,
        );
        const subject: IAutoMovieVector3 | null = resolvePerformShotTarget(
          context,
          {
            target: intent.on,
            path: `${path}.on`,
            label: "coverage target",
            subject: "a coverage subject",
            seconds: 0,
            formationsFramed: true,
          },
        );
        if (
          camera !== undefined &&
          intent.camera !== liveCamera &&
          first === undefined &&
          usable.framed &&
          usable.moved &&
          subject !== null
        )
          jobs.push({ intent, camera });
      },
    );
    return jobs;
  }

  /*
   * Refuse a camera the framing solve cannot compile a move from.
   */
  function validateFramingCamera(
    context: IAutoMovieEnginePerformShotGateContext,
    camera: IAutoMovieCamera,
    path: string,
  ): void {
    if (camera.fovY <= 0 || camera.fovY >= 180)
      context.out.push(
        "range",
        `${path}.fovY`,
        `a camera that frames must have a vertical field of view within (0, 180)°, but "${describeInvalidValue(camera.id)}" has ${describeInvalidValue(camera.fovY)}`,
        camera.fovY,
      );
  }

  interface IGateCoverageUsable {
    framed: boolean;
    moved: boolean;
  }

  /*
   * What one action's clip carries after its region mask, cached by action only
   * while that actor's overlap pairs are compared.
   */
  interface ICarriedContent {
    /*
     * Bones authored by at least one key and retained by the action's region.
     */
    bones: Set<AutoMovieHumanoidBone>;

    /*
     * Whether a face-region key authors an expression.
     */
    expression: boolean;

    /*
     * Whether the action's key and layering policy retain a pose root.
     */
    root: boolean;
  }

  /*
   * The channels one clip carries after its region mask.
   */
  function carriedContent(
    motion: IAutoMovieMotion | null,
    region: AutoMovieBodyRegion,
    layered: boolean,
  ): ICarriedContent {
    const allowed: Set<AutoMovieHumanoidBone> = new Set(bodyRegionBones(region));
    const content: ICarriedContent = {
      bones: new Set(),
      expression: false,
      root: false,
    };
    if (motion === null) return content;
    for (const keyframe of motion.keyframes) {
      for (const joint of keyframe.pose.joints)
        if (allowed.has(joint.bone)) content.bones.add(joint.bone);
      if (
        keyframe.pose.root !== null &&
        (!layered || region === "lowerBody" || region === "fullBody")
      )
        content.root = true;
      if (keyframe.expression !== null && region === "face")
        content.expression = true;
    }
    return content;
  }

  interface IGatePerformShotRegionOverlapsByActorEntryItem {
    action: IAutoMovieActionCall;
    index: number;
  }

  interface IGatePerformShotRegionOverlapsListItem {
    action: IAutoMovieActionCall;
    index: number;
  }

  interface IGatePerformShotRegionOverlapsSortedItem {
    action: IAutoMovieActionCall;
    index: number;
  }

  /*
   * Refuse an arm verb asked of a rig whose elbow cannot bend that arm.
   */
  function refuseUnbendableArm(
    context: IAutoMovieEnginePerformShotGateContext,
    side: "left" | "right",
    path: string,
    performers: readonly string[],
  ): void {
    for (const performer of performers) {
      const rig: IAutoMovieSkeleton | null = context.skeleton(performer);
      if (rig === null) continue;
      const fault: IAutoMovieArmChainFault | null = armChainFault(rig, side);
      if (fault === null) continue;
      context.out.push(
        "type",
        path,
        `"${describeInvalidValue(performer)}" cannot perform an arm verb on its ${side} arm: ${fault.reason}`,
        side,
      );
    }
  }

  /*
   * The four handoff kinds in emission order, each with the end it fires at.
   */
  const HANDOFF_KINDS: ReadonlyArray<
    readonly [IAutoMovieInteractionEvent["kind"], "start" | "end"]
  > = [
    ["grab", "start"],
    ["attach", "start"],
    ["detach", "end"],
    ["release", "end"],
  ];

  /*
   * A sign on one screen axis: toward negative, none, or toward positive.
   */
  type Sign = -1 | 0 | 1;

  /*
   * Files an axis finding when an unseen cut puts the camera across the axis.
   */
  function inspectAxis(
    diagnostics: IAutoMovieGrammarDiagnostic[],
    previous: IAutoMovieNormalizedGrammarShot,
    incoming: IAutoMovieNormalizedGrammarShot,
  ): void {
    if (
      previous.actionAxis === null ||
      incoming.actionAxis === null ||
      previous.actionAxis[0] !== incoming.actionAxis[0] ||
      previous.actionAxis[1] !== incoming.actionAxis[1] ||
      crossesActionAxisOnScreen(previous) ||
      crossesActionAxisOnScreen(incoming)
    )
      return;
    const previousSide: Sign = actionAxisSide(previous, "end");
    const incomingSide: Sign = actionAxisSide(incoming, "start");
    if (previousSide === 0 || incomingSide === 0 || previousSide === incomingSide)
      return;
    const halfPlane: string = previousSide > 0 ? "positive" : "negative";
    diagnostics.push({
      code: "grammar-axis-crossed",
      severity: "error",
      shot: incoming.id,
      previousShot: previous.id,
      fact: `cut "${previous.id}" -> "${incoming.id}" moves the camera from the ${halfPlane} to the ${halfPlane === "positive" ? "negative" : "positive"} half-plane of axis "${previous.actionAxis[0]}"-"${previous.actionAxis[1]}"`,
      impact:
        "the unseen axis crossing reverses established left-right geography",
      recovery: `keep camera "${incoming.id}" on the ${halfPlane} half-plane, show the crossing on screen, insert a neutral shot on the action axis, or mark axis-cross`,
    });
  }

  /*
   * Files an eyeline finding when a reverse or a continuation of the outgoing
   * primary subject's gaze reads the wrong way on screen.
   */
  function inspectEyeline(
    diagnostics: IAutoMovieGrammarDiagnostic[],
    previous: IAutoMovieNormalizedGrammarShot,
    incoming: IAutoMovieNormalizedGrammarShot,
  ): void {
    if (previous.primarySubject === null || incoming.primarySubject === null)
      return;
    const outgoing: IAutoMovieGrammarSubjectObservation =
      previous.subjectById.get(previous.primarySubject)!;
    if (outgoing.eyeline === null) return;
    const targetId: string = outgoing.eyeline.target;
    const incomingLooker: IAutoMovieGrammarSubjectObservation | undefined =
      incoming.subjectById.get(incoming.primarySubject);
    if (incomingLooker === undefined || incomingLooker.eyeline === null) return;
    const incomingTargetId: string = incomingLooker.eyeline.target;
    const reverse: boolean =
      incomingLooker.id === targetId && incomingTargetId === outgoing.id;
    const continuation: boolean =
      incomingLooker.id === outgoing.id && incomingTargetId === targetId;
    if (reverse === false && continuation === false) return;
    const outgoingSide: IScreenRelation = relativeScreenDirection(
      previous.camera.end,
      outgoing.end,
      outgoing.eyeline.end,
    );
    const incomingSide: IScreenRelation = relativeScreenDirection(
      incoming.camera.start,
      incomingLooker.start,
      incomingLooker.eyeline.start,
    );
    const expectedMultiplier: number = reverse ? -1 : 1;
    function matches(outgoingValue: Sign, incomingValue: Sign): boolean {
      return (
        outgoingValue === 0 ||
        incomingValue === 0 ||
        incomingValue === outgoingValue * expectedMultiplier
      );
    }
    if (
      matches(outgoingSide.horizontal, incomingSide.horizontal) &&
      matches(outgoingSide.vertical, incomingSide.vertical)
    )
      return;
    diagnostics.push({
      code: "grammar-eyeline",
      severity: "warning",
      shot: incoming.id,
      previousShot: previous.id,
      fact: `eyeline "${outgoing.id}" -> "${targetId}" reads ${screenRelation(outgoingSide)}, but incoming "${incomingLooker.id}" -> "${incomingTargetId}" reads ${screenRelation(incomingSide)} instead of the ${reverse ? "opposite" : "same"} screen relation`,
      impact:
        "the reverse relative screen position breaks the established eyeline match",
      recovery: `place camera "${incoming.id}" on the prior eyeline half-plane, insert a neutral look shot, or mark eyeline-break`,
    });
  }

  /*
   * Files a finding when the shared subject's screen motion reverses at a cut.
   */
  function inspectScreenDirection(
    diagnostics: IAutoMovieGrammarDiagnostic[],
    previous: IAutoMovieNormalizedGrammarShot,
    incoming: IAutoMovieNormalizedGrammarShot,
    outgoing: IAutoMovieGrammarSubjectObservation,
    arriving: IAutoMovieGrammarSubjectObservation,
  ): void {
    const outgoingDirection: Sign = screenMotionDirection(previous, outgoing);
    const incomingDirection: Sign = screenMotionDirection(incoming, arriving);
    if (
      outgoingDirection === 0 ||
      incomingDirection === 0 ||
      outgoingDirection === incomingDirection
    )
      return;
    diagnostics.push({
      code: "grammar-screen-direction",
      severity: "error",
      shot: incoming.id,
      previousShot: previous.id,
      fact: `"${outgoing.id}" moves screen-${outgoingDirection > 0 ? "right" : "left"} in "${previous.id}" then screen-${incomingDirection > 0 ? "right" : "left"} in "${incoming.id}"`,
      impact:
        "the reversal can read as the subject turning around or changing destination",
      recovery: `keep "${outgoing.id}" moving screen-${outgoingDirection > 0 ? "right" : "left"}, cross the camera visibly, or insert a neutral head-on shot`,
    });
  }

  /*
   * Which ground-plane side of the action axis the camera stands on.
   */
  function actionAxisSide(
    shot: IAutoMovieNormalizedGrammarShot,
    boundary: "start" | "end",
  ): Sign {
    const first: IAutoMovieGrammarSubjectObservation = shot.subjectById.get(
      shot.actionAxis![0],
    )!;
    const second: IAutoMovieGrammarSubjectObservation = shot.subjectById.get(
      shot.actionAxis![1],
    )!;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      second[boundary],
      first[boundary],
    );
    const camera: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      shot.camera[boundary].position,
      first[boundary],
    );
    return sign(axis.x * camera.z - axis.z * camera.x);
  }

  /*
   * Whether the camera visibly crosses the shot's own axis between boundaries.
   */
  function crossesActionAxisOnScreen(
    shot: IAutoMovieNormalizedGrammarShot,
  ): boolean {
    if (shot.actionAxis === null) return false;
    const start: Sign = actionAxisSide(shot, "start");
    const end: Sign = actionAxisSide(shot, "end");
    return start !== 0 && end !== 0 && start !== end;
  }

  /*
   * Signed screen offset of a target from a subject, per axis.
   */
  interface IScreenRelation {
    /*
     * Positive when the target is screen-right of the subject.
     */
    horizontal: Sign;

    /*
     * Positive when the target is above the subject on screen.
     */
    vertical: Sign;
  }

  /*
   * Target offset from the subject; neutral when either depth is at or below
   * AutoMovieEngineGrammarEpsilon.
   */
  function relativeScreenDirection(
    camera: IAutoMovieGrammarCameraObservation,
    subject: IAutoMovieVector3,
    target: IAutoMovieVector3,
  ): IScreenRelation {
    const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);
    const from: IAutoMovieProjectToNdc.IResult = projectToNdc(
      camera,
      subject,
      halfY,
      camera.aspect,
    );
    const to: IAutoMovieProjectToNdc.IResult = projectToNdc(
      camera,
      target,
      halfY,
      camera.aspect,
    );
    if (from.depth <= AutoMovieEngineGrammarEpsilon || to.depth <= AutoMovieEngineGrammarEpsilon)
      return { horizontal: 0, vertical: 0 };
    return {
      horizontal: sign(to.ndcX - from.ndcX),
      vertical: sign(to.ndcY - from.ndcY),
    };
  }

  /*
   * Horizontal screen motion of a subject from its first to its last frame.
   */
  function screenMotionDirection(
    shot: IAutoMovieNormalizedGrammarShot,
    subject: IAutoMovieGrammarSubjectObservation,
  ): Sign {
    const startHalfY: number = Math.tan((shot.camera.start.fovY * Math.PI) / 360);
    const endHalfY: number = Math.tan((shot.camera.end.fovY * Math.PI) / 360);
    const start: IAutoMovieProjectToNdc.IResult = projectToNdc(
      shot.camera.start,
      subject.start,
      startHalfY,
      shot.camera.start.aspect,
    );
    const end: IAutoMovieProjectToNdc.IResult = projectToNdc(
      shot.camera.end,
      subject.end,
      endHalfY,
      shot.camera.end.aspect,
    );
    if (start.depth <= AutoMovieEngineGrammarEpsilon || end.depth <= AutoMovieEngineGrammarEpsilon) return 0;
    return sign(end.ndcX - start.ndcX);
  }

  /*
   * Degrees between camera bearings across a cut; 180 when their length product
   * is at or below AutoMovieEngineGrammarEpsilon.
   */
  function cameraBearingAngleDegrees(
    previousSubject: IAutoMovieVector3,
    incomingSubject: IAutoMovieVector3,
    previousCamera: IAutoMovieVector3,
    incomingCamera: IAutoMovieVector3,
  ): number {
    const previous: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      previousCamera,
      previousSubject,
    );
    const incoming: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      incomingCamera,
      incomingSubject,
    );
    const lengths: number = AutoMovieEngineVector3.length(previous) * AutoMovieEngineVector3.length(incoming);
    if (lengths <= AutoMovieEngineGrammarEpsilon) return 180;
    const cosine: number = Math.max(
      -1,
      Math.min(1, AutoMovieEngineVector3.dot(previous, incoming) / lengths),
    );
    return (Math.acos(cosine) * 180) / Math.PI;
  }

  /*
   * The sign of `value`, zero inside the `AutoMovieEngineGrammarEpsilon` dead band.
   */
  function sign(value: number): Sign {
    return Math.abs(value) <= AutoMovieEngineGrammarEpsilon ? 0 : value > 0 ? 1 : -1;
  }

  /*
   * A screen relation in finding prose, such as `screen-left/above`.
   */
  function screenRelation(direction: IScreenRelation): string {
    return [
      direction.horizontal === 0
        ? "screen-center"
        : `screen-${direction.horizontal > 0 ? "right" : "left"}`,
      direction.vertical === 0
        ? "level"
        : direction.vertical > 0
          ? "above"
          : "below",
    ].join("/");
  }

  /*
   * The twelve edges of any eight-corner box, as index pairs.
   *
   * Both corner lists below are built by nesting three two-valued choices, so a
   * corner's index is those three choices read as bits and an edge is a pair
   * differing in exactly one of them. The same twelve pairs therefore name the
   * box's edges and the frustum's.
   */
  const BOX_EDGES: ReadonlyArray<readonly [number, number]> = [
    [0, 1],
    [0, 2],
    [0, 4],
    [1, 3],
    [1, 5],
    [2, 3],
    [2, 6],
    [3, 7],
    [4, 5],
    [4, 6],
    [5, 7],
    [6, 7],
  ];

  /*
   * The eight world corners of a perspective frustum, near plane first.
   */
  function frustumCorners(
    props: IFrustumCornersProps,
    halfX: number,
    crop: IAutoMovieDeliveryCropNdc,
  ): IAutoMovieVector3[] {
    return [props.near, props.far].flatMap((depth: number): IAutoMovieVector3[] =>
      [crop.left, crop.right].flatMap((sx: number): IAutoMovieVector3[] =>
        [crop.bottom, crop.top].map(
          (sy: number): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              props.camera.position,
              AutoMovieEngineQuaternion.rotateVector(props.camera.rotation, {
                x: sx * depth * halfX,
                y: sy * depth * props.halfY,
                z: -depth,
              }),
            ),
        ),
      ),
    );
  }

  /*
   * Whether a world-space segment meets an axis-aligned box (slab clipping).
   */
  function segmentMeetsBox(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    min: IAutoMovieVector3,
    max: IAutoMovieVector3,
  ): boolean {
    let lower: number = 0;
    let upper: number = 1;
    for (const axis of ["x", "y", "z"] as const) {
      const start: number = from[axis];
      const slope: number = to[axis] - start;
      // Parallel to this pair of slabs: the whole segment shares one coordinate,
      // so the slab decides it outright and there is no crossing to narrow with.
      if (slope === 0) {
        if (start < min[axis] || start > max[axis]) return false;
        continue;
      }
      const first: number = (min[axis] - start) / slope;
      const second: number = (max[axis] - start) / slope;
      lower = Math.max(lower, Math.min(first, second));
      upper = Math.min(upper, Math.max(first, second));
      if (lower > upper) return false;
    }
    return true;
  }

  interface IFrustumCornersProps {
    camera: IAutoMovieResolvedCamera;
    near: number;
    far: number;
    halfY: number;
  }

  /*
   * One of the six frustum half-spaces at a camera-local point, written so the
   * inside is `<= 0`: near, far, right, left, top, bottom in that order.
   */
  function planeValue(
    frustum: IPlaneValueFrustum,
    plane: number,
    point: IAutoMovieVector3,
  ): number {
    switch (plane) {
      case 0:
        return frustum.near + point.z;
      case 1:
        return -point.z - frustum.far;
      case 2:
        return point.x + frustum.crop.right * point.z * frustum.halfX;
      case 3:
        return -point.x - frustum.crop.left * point.z * frustum.halfX;
      case 4:
        return point.y + frustum.crop.top * point.z * frustum.halfY;
      default:
        return -point.y - frustum.crop.bottom * point.z * frustum.halfY;
    }
  }

  interface IPlaneValueFrustum {
    near: number;
    far: number;
    halfX: number;
    halfY: number;
    crop: IAutoMovieDeliveryCropNdc;
  }

  /*
   * The reference that replaces UP when the aim is parallel to it.
   */
  const BACK: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

  /*
   * Event order at one instant: cause before effect, pickup before release.
   */
  const EVENT_KIND_ORDER: Record<IAutoMovieInteractionEvent["kind"], number> = {
    contact: 0,
    hit: 1,
    fall: 2,
    grab: 3,
    attach: 4,
    detach: 5,
    release: 6,
  };

  interface IPerformShotCameras {
    liveCamera: string | null;
    coverageJobs: IAutoMoviePerformShotCoverageJob[];
  }

  interface IPerformShotLaunched {
    clips: IAutoMovieClip[];
    events: IAutoMovieInteractionEvent[];
  }

  /*
   * One measured foot above the ground available to its window.
   */
  interface IScopedFoot {
    time: number;
    position: IAutoMovieVector3;
    height: number;
  }

  /*
   * Model-ground origin offsets and an eligible foot probe within one window.
   */
  interface IScopedGaitGround {
    low: number;
    high: number;
    foot?: IScopedFoot;
  }

  /*
   * Check full-cycle windows for contact or a ground-aligned locomotion path. The
   * rig supplies ankle pivots, so an unpinned ankle alone cannot diagnose an
   * unsupported sole. In the reference gait the root moves the model's ground
   * plane (local Y=0 before articulation) and may bob around that plane.
   */
  function checkScopedGaitContacts(props: ICheckScopedGaitContactsProps): void {
    if (props.period <= 0) return;
    const { indexAt, windowStarts } = props.scope;
    const contacted: Set<number> = new Set();
    for (const plant of props.plants)
      for (
        let window: number = indexAt(plant.start);
        windowStarts[window] !== undefined && windowStarts[window]! <= plant.end;
        ++window
      )
        contacted.add(window);
    for (const [window, { low, high, foot }] of props.groundEvidence) {
      const end: number = Math.min(
        windowStarts[window + 1] ?? props.duration,
        props.duration,
      );
      if (
        end - windowStarts[window]! >= props.period &&
        foot !== undefined &&
        !contacted.has(window) &&
        (low > STATIC_SUPPORT_HEIGHT_EPSILON ||
          high < -STATIC_SUPPORT_HEIGHT_EPSILON)
      )
        props.out.push(
          "range",
          props.path,
          "the authored floor of a full gait cycle must meet its eligible support",
          { ...foot, rootOffset: { low, high } },
        );
    }
  }

  interface IPlantPerformShotStanceFeetPlantPerformShotStanceFeetAdmission {
    duration: number;
    out: IAutoMovieViolationAppendSink;
  }

  interface ICheckScopedGaitContactsProps {
    scope: IStageGround;
    period: number;
    duration: number;
    plants: readonly IAutoMovieFootPlant[];
    groundEvidence: ReadonlyMap<number, IScopedGaitGround>;
    out: IAutoMovieViolationAppendSink;
    path: string;
  }

  interface IPreparePlaybackTimelineShotByIdEntry {
    shot: IAutoMovieShot;
    index: number;
  }

  interface IPreparePlaybackTimelineExisting {
    shot: IAutoMovieShot;
    index: number;
  }

  interface IPreparePlaybackTimelineFound {
    shot: IAutoMovieShot;
    index: number;
  }

  /*
   * One element's rest-pose world transform, or `null` when it cannot be placed.
   */
  function elementFrame(
    environment: IAutoMovieBuiltEnvironment,
    id: string,
  ): IAutoMovieTransform | null {
    const matrix: number[] | null = builtElementRestMatrices(environment)(id);
    return matrix === null ? null : transformOf(matrix);
  }

  /*
   * Decompose a world matrix into a transform with a renormalized rotation.
   */
  function transformOf(matrix: number[]): IAutoMovieTransform {
    const world: IAutoMovieMatrix4.IDecomposeResult =
      AutoMovieEngineMatrix4.decompose(matrix);
    return {
      translation: world.position,
      rotation: AutoMovieEngineQuaternion.normalize(world.rotation),
      scale: world.scale,
    };
  }

  interface IPropAnchorFrameAnchor {
    x: number;
    z: number;
  }

  /*
   * Relative tolerance below which a face normal counts as horizontal.
   */
  const EDGE_ON_TOLERANCE: number = 1e-9;

  /*
   * The plane a transform carries its local XZ plane onto, spelled as the height
   * rule surfaceHeightAt reads, or `null` when that image stands edge-on
   * to the ground.
   *
   * The face is spanned by the images of local `+X` and `+Z`, so its normal is
   * their cross product and it passes through the transform's own origin. A
   * normal with no vertical component of its own is the vertical face, and a
   * transform that collapses the face to a line or a point answers with the zero
   * normal, which the same comparison catches: in both, the height over `(x, z)`
   * is not a function, so there is no rule to read it by. The test is taken
   * against the normal's own length rather than against a length in metres, so a
   * face states its tilt the same way at whatever size it was staged.
   */
  function facePlane(matrix: number[]): IAutoMovieHeightSurface | null {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      { x: matrix[0]!, y: matrix[1]!, z: matrix[2]! },
      { x: matrix[8]!, y: matrix[9]!, z: matrix[10]! },
    );
    if (Math.abs(normal.y) <= EDGE_ON_TOLERANCE * AutoMovieEngineVector3.length(normal))
      return null;
    const slopeX: number = -normal.x / normal.y;
    const slopeZ: number = -normal.z / normal.y;
    return {
      height: {
        kind: "plane",
        originHeight: matrix[13]! - slopeX * matrix[12]! - slopeZ * matrix[14]!,
        slopeX,
        slopeZ,
      },
    };
  }

  /*
   * Default smallest camera-bearing change of a same-size cut, in degrees.
   */
  const DEFAULT_MINIMUM_CUT_ANGLE_DEGREES: number = 30;

  /*
   * Default primary-subject displacement that demands a wide shot, in metres.
   */
  const DEFAULT_REESTABLISH_DISTANCE: number = 10;

  /*
   * A shot's size at one boundary, as `measureGrammarShotSize` answers it.
   */
  type Framing = AutoMovieCameraFraming | null;

  /*
   * Reads a shot's measured size at one boundary, measuring each pair once.
   */
  type ShotSizeOf = (
    shot: IAutoMovieNormalizedGrammarShot,
    boundary: "start" | "end",
  ) => Framing;

  /*
   * Shot and intent as one lookup key.
   *
   * Separated by a character no declared intent carries, so two distinct claims
   * cannot collide however a shot happens to be named.
   */
  function claimKey(shot: string, intent: AutoMovieGrammarStyleIntent): string {
    return `${shot}|${intent}`;
  }

  /*
   * A size reader that measures each shot boundary at most once per read; the
   * shot-size check, the jump-cut comparison and both re-establishing checks ask
   * for the same boundaries.
   */
  function memoizedShotSize(): ShotSizeOf {
    const sizes: Map<
      IAutoMovieNormalizedGrammarShot,
      Partial<Record<"start" | "end", Framing>>
    > = new Map();
    return (
      shot: IAutoMovieNormalizedGrammarShot,
      boundary: "start" | "end",
    ): Framing => {
      let known: Partial<Record<"start" | "end", Framing>> | undefined =
        sizes.get(shot);
      if (known === undefined) {
        known = {};
        sizes.set(shot, known);
      }
      const cached: Framing | undefined = known[boundary];
      if (cached !== undefined) return cached;
      const measured: Framing = measureGrammarShotSize(shot, boundary);
      known[boundary] = measured;
      return measured;
    };
  }

  /*
   * Files a shot-size finding when either boundary misses the declared size.
   */
  function inspectShotSize(
    diagnostics: IAutoMovieGrammarDiagnostic[],
    shot: IAutoMovieNormalizedGrammarShot,
    sizeOf: ShotSizeOf,
  ): void {
    if (shot.primarySubject === null || shot.declaredShotSize === null) return;
    const start: Framing = sizeOf(shot, "start");
    const end: Framing = sizeOf(shot, "end");
    const measured: IAutoMovieCameraIntent["framing"][] = [start, end].flatMap(
      (value: Framing): IAutoMovieCameraIntent["framing"][] =>
        value === null ? [] : [value],
    );
    if (
      measured.length === 0 ||
      measured.every(
        (value: IAutoMovieCameraIntent["framing"]): boolean =>
          value === shot.declaredShotSize,
      )
    )
      return;
    diagnostics.push({
      code: "grammar-shot-size",
      severity: "warning",
      shot: shot.id,
      previousShot: null,
      fact: `shot "${shot.id}" declares ${shot.declaredShotSize} framing but projects "${shot.primarySubject}" as ${start ?? "unmeasurable"} -> ${end ?? "unmeasurable"}`,
      impact:
        "the rendered subject scale does not deliver the authored shot-size hierarchy",
      recovery: `move camera "${shot.id}" to measure as ${shot.declaredShotSize}, change its lens, or correct the declared framing`,
    });
  }

  /*
   * One graded camera sample of the realization record.
   */
  type ICameraOutcome = IAutoMovieCompiledContractRealization["camera"][number];

  /*
   * One graded opening or closing state of the realization record.
   */
  type IStateOutcome = IAutoMovieCompiledContractRealization["opening"][number];

  /*
   * Vector-component and absolute quaternion-dot comparison tolerance; the
   * metrics differ.
   */
  const TRANSFORM_TOLERANCE: number = 1e-9;

  /*
   * Whether a compiled formation is the one compact runtime its design asks for:
   * the designed count, split between anonymous slots and heroes, and chunks
   * indexed in order that tile `[0, count)` without gaps.
   */
  function compactFormationPasses(
    design: IAutoMovieFormationDesign,
    formation: IAutoMovieCompiledFormation,
  ): boolean {
    if (
      formation.count !== design.count ||
      formation.anonymousCount + formation.heroes.length !== design.count
    )
      return false;
    let start: number = 0;
    for (let index: number = 0; index < formation.chunks.length; ++index) {
      const chunk: IAutoMovieFormationChunk = formation.chunks[index]!;
      if (chunk.index !== index || chunk.start !== start || chunk.count <= 0)
        return false;
      start += chunk.count;
    }
    return start === design.count;
  }

  /*
   * Whether every promoted hero has a scene node within the declared transform
   * comparison tolerance, built from the design's model group.
   */
  function heroesMaterialized(
    reader: IAutoMovieShotContractSubjectReader,
    design: IAutoMovieFormationDesign,
    formation: IAutoMovieCompiledFormation,
  ): boolean {
    return formation.heroes.every(
      (hero: IAutoMovieCompiledFormationHero): boolean => {
        const node: IAutoMovieSceneNode | undefined = reader.node(hero.actor);
        return (
          node !== undefined &&
          vectorClose(node.transform.translation, hero.transform.translation) &&
          quaternionClose(node.transform.rotation, hero.transform.rotation) &&
          vectorClose(node.transform.scale, hero.transform.scale) &&
          node.model === productionRuntimeModelId(design.model)
        );
      },
    );
  }

  /*
   * Whether two vectors agree on every component within the tolerance.
   */
  function vectorClose(
    left: IAutoMovieVector3,
    right: IAutoMovieVector3,
  ): boolean {
    return (
      Math.abs(left.x - right.x) <= TRANSFORM_TOLERANCE &&
      Math.abs(left.y - right.y) <= TRANSFORM_TOLERANCE &&
      Math.abs(left.z - right.z) <= TRANSFORM_TOLERANCE
    );
  }

  /*
   * Whether two unit quaternions name the same rotation within the tolerance; `q`
   * and `-q` are the same rotation, so the absolute dot product is compared with
   * one.
   */
  function quaternionClose(
    left: IAutoMovieTransform["rotation"],
    right: IAutoMovieTransform["rotation"],
  ): boolean {
    return (
      Math.abs(
        Math.abs(
          left.x * right.x +
            left.y * right.y +
            left.z * right.z +
            left.w * right.w,
        ) - 1,
      ) <= TRANSFORM_TOLERANCE
    );
  }

  interface IRealizeShotContractSamplesEntry {
    id: string;
    time: number;
  }

  interface IRealizeShotContractSample {
    id: string;
    time: number;
  }

  /*
   * The whole uncropped gate, what an omitted crop means.
   */
  const WHOLE_DELIVERY_CROP: IAutoMovieDeliveryCrop = {
    left: 0,
    top: 0,
    right: 1,
    bottom: 1,
  };

  /*
   * Model-space forward, `+Z`, rotated into the world to state `facing`.
   */
  const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

  /*
   * A borrowed performance and its original shot-list position, held by the
   * snapshot's per-call node index.
   */
  interface IPerformanceEntry {
    /*
     * Motion reference and startOffset defining this node's pose-local clock.
     */
    performance: IAutoMovieShot["performances"][number];

    /*
     * Original shot.performances position named by duplicate-node errors.
     */
    index: number;
  }

  /*
   * The per-call lookups one actor's state derives from.
   */
  interface IResolveBeatSnapshotResolveContext {
    /*
     * Shot-local seconds the snapshot is taken at.
     */
    instant: number;

    /*
     * Per-call lazy object-channel samples, shared at each exact shot instant.
     */
    channelsAt: (time: number) => ReadonlyMap<string, IAutoMovieSampledChannel>;

    /*
     * Nodes some object-motion track translates; only these can be baked.
     */
    bakedNodes: ReadonlySet<string>;

    /*
     * Accepted motion identities with their original input positions.
     */
    motionById: ReadonlyMap<string, IResolveBeatSnapshotResolveContextMotionByIdEntry>;

    /*
     * Unique node performances with pose clocks and duplicate-report positions.
     */
    performanceByNode: ReadonlyMap<string, IPerformanceEntry>;

    /*
     * Borrowed persistent binding per uniquely admitted mount node.
     */
    mountByNode: ReadonlyMap<string, IAutoMovieMountBinding>;

    /*
     * Borrowed world-space plant runs per uniquely admitted plant entry.
     */
    plantsByNode: ReadonlyMap<string, readonly IAutoMovieBeatEndFootPlant[]>;
  }

  interface IResolveBeatSnapshotResolveContextMotionByIdEntry {
    motion: IAutoMovieMotion;
    index: number;
  }

  /*
   * A baked world transform and its trailing velocity, overriding the fold.
   */
  interface IWorldOverride {
    /*
     * Effective world TRS composed from the shot-local object-channel authority.
     */
    transform: IAutoMovieTransform;

    /*
     * Backward world velocity in metres per second, zero for an unreadable
     * difference window.
     */
    rootVelocity: IAutoMovieVector3;
  }

  /*
   * Ids of every node an object-motion track translates.
   */
  function translatedNodes(clips: readonly IAutoMovieClip[]): Set<string> {
    const nodes: Set<string> = new Set();
    for (const clip of clips)
      for (const track of clip.tracks)
        if (track.channel.kind === "node" && track.channel.path === "translation")
          nodes.add(track.channel.node);
    return nodes;
  }

  /*
   * One scene actor's state: sampled when it plays a motion, held otherwise.
   */
  function actorAt(
    context: IResolveBeatSnapshotResolveContext,
    node: IAutoMovieSceneNode,
  ): IAutoMovieBeatEndActorState {
    const performed: IPerformanceEntry | undefined =
      context.performanceByNode.get(node.id);
    const motionId: string | null =
      performed === undefined ? node.motion : performed.performance.motion;
    const localTime: number =
      performed === undefined
        ? context.instant
        : Math.max(0, context.instant - performed.performance.startOffset);
    const bakedTransform: IAutoMovieTransform | null = context.bakedNodes.has(
      node.id,
    )
      ? bakedTransformFromChannels(context.channelsAt(context.instant), node.id)
      : null;
    const world: IWorldOverride | null =
      bakedTransform === null
        ? null
        : {
            transform: bakedTransform,
            rootVelocity: bakedVelocity(
              context.channelsAt,
              node.id,
              context.instant,
              Math.max(0, performed?.performance.startOffset ?? 0),
            ),
          };
    const motion: IActorAtMotion | undefined =
      motionId === null ? undefined : context.motionById.get(motionId);
    if (motionId !== null && motion === undefined)
      throw new Error(`motion "${motionId}" was not provided`);
    return actorState({
      node,
      motion:
        motionId === null || motion === undefined
          ? null
          : { id: motionId, clip: motion.motion },
      localTime,
      pose:
        motion === undefined
          ? node.pose
          : AutoMovieEngineMotionSampling.samplePose(motion.motion, localTime),
      mount: context.mountByNode.get(node.id) ?? null,
      plants: context.plantsByNode.get(node.id),
      world,
    });
  }

  /*
   * Trailing world velocity of the baked object-authority sequence at `t`,
   * differenced over the last AutoMovieEngineVelocityDt without crossing the actor's
   * performance start. Each end reads shot-clock translation authority. Zero
   * before or at that start, or when the earlier end has no translation sample
   * because authority has only just begun.
   */
  function bakedVelocity(
    channelsAt: (time: number) => ReadonlyMap<string, IAutoMovieSampledChannel>,
    node: string,
    t: number,
    start: number,
  ): IAutoMovieVector3 {
    if (t <= start) return ZERO;
    const key: string = AutoMovieEngineResolve.channelKey({ kind: "node", node, path: "translation" });
    const t0: number = Math.max(start, t - AutoMovieEngineVelocityDt);
    const p1: IAutoMovieSampledChannel | undefined = channelsAt(t).get(key);
    const p0: IAutoMovieSampledChannel | undefined = channelsAt(t0).get(key);
    if (p1 === undefined || p0 === undefined) return ZERO;
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(vectorOf(p1.value), vectorOf(p0.value)),
      1 / (t - t0),
    );
  }

  /*
   * A sampled translation channel's value as a vector.
   */
  function vectorOf(value: readonly number[]): IAutoMovieVector3 {
    return {
      x: value[0]!,
      y: value[1]!,
      z: value[2]!,
    };
  }

  /*
   * Assemble one actor's state from what actorAt resolved.
   */
  function actorState(props: IActorStateProps): IAutoMovieBeatEndActorState {
    const transform: IAutoMovieTransform =
      props.world !== null
        ? props.world.transform
        : foldRoot(props.node.transform, props.pose?.root ?? null);
    const gaitPhase: number | null =
      props.motion === null
        ? null
        : gaitPhaseOf(props.motion.clip, props.localTime);
    const source: IAutoMovieMotion | undefined = props.motion?.clip;
    const gaitPeriod: number | undefined =
      gaitPhase === null
        ? undefined
        : (source?.gaitCycle?.period ?? source?.duration);
    return {
      node: props.node.id,
      transform,
      facing: AutoMovieEngineQuaternion.rotateVector(transform.rotation, FORWARD),
      pose: props.pose === null ? null : { ...props.pose, root: null },
      motion: props.motion === null ? null : props.motion.id,
      localTime: props.localTime,
      gaitPhase,
      ...(gaitPeriod === undefined ? {} : { gaitPeriod }),
      // A baked child reads its carrier's world motion over its own active
      // performance window; any other actor's velocity is its clip root's.
      rootVelocity:
        props.world !== null
          ? props.world.rootVelocity
          : props.motion === null
            ? null
            : rootVelocityOf(props.node, props.motion.clip, props.localTime),
      footPlants: plantsAtEnd(props.plants, props.localTime),
      mount: props.mount,
    };
  }

  interface IResolveBeatSnapshotMotionByIdEntry {
    motion: IAutoMovieMotion;
    index: number;
  }

  interface IResolveBeatSnapshotExisting {
    motion: IAutoMovieMotion;
    index: number;
  }

  interface IActorAtMotion {
    motion: IAutoMovieMotion;
    index: number;
  }

  interface IActorStatePropsMotion {
    id: string;
    clip: IAutoMovieMotion;
  }

  interface IActorStateProps {
    node: IAutoMovieSceneNode;
    motion: IActorStatePropsMotion | null;
    localTime: number;
    pose: IAutoMoviePose | null;
    mount: IAutoMovieMountBinding | null;
    plants: readonly IAutoMovieBeatEndFootPlant[] | undefined;
    world: IWorldOverride | null;
  }

  interface IResolveMotionTakeAnchorResolveMotionTakeAnchorSelection {
    outputSeconds: number;
    entry?: number;
    side?: IAutoMovieMotionTakeAnchor["side"];
  }

  /*
   * Assumed render aspect (width / height); the scene camera carries none.
   */
  const DEFAULT_ASPECT: number = 16 / 9;

  interface IResolvePoseKeypointsProjected {
    ndcX: number;
    ndcY: number;
    depth: number;
  }

  /*
   * Default visual-read sampling rate, in samples per second.
   */
  const DEFAULT_SAMPLE_RATE: number = 12;

  /*
   * Default body radius, in metres, a contact point must land within.
   */
  const DEFAULT_CONTACT_RADIUS: number = 1.0;

  /*
   * Default silhouette half-width, in metres, a torso-sized radius.
   */
  const DEFAULT_SILHOUETTE_RADIUS: number = 0.35;

  /*
   * A performance whose node and motion both resolved.
   */
  interface IPerformer {
    /*
     * Scene-node identity used in advisory note text.
     */
    name: string;

    /*
     * Borrowed staged placement folded with the sampled pose root.
     */
    node: IAutoMovieSceneNode;

    /*
     * Borrowed compiled motion sampled for this performance.
     */
    motion: IAutoMovieMotion;

    /*
     * Shot-local seconds subtracted before sampling the pose-local clock.
     */
    offset: number;
  }

  /*
   * The framing and silhouette notes, from one table of cameras and roots.
   */
  function cameraNotes(props: ICameraNotesProps): IAutoMovieReviewNote[] {
    const notes: IAutoMovieReviewNote[] = [];
    const camera: IAutoMovieCamera = props.camera;
    const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);
    const cameras: IAutoMovieResolvedCamera[] = props.times.map(
      (time: number): IAutoMovieResolvedCamera =>
        resolveCameraAt(
          camera.transform,
          props.shot.cameraMotion,
          camera.id,
          time,
        ),
    );
    const roots: IAutoMovieVector3[][] = props.performers.map(
      (performer: IPerformer): IAutoMovieVector3[] =>
        props.times.map(
          (time: number): IAutoMovieVector3 => worldRootAt(performer, time),
        ),
    );

    props.performers.forEach((actor: IPerformer, p: number): void => {
      const off: number = props.times.findIndex(
        (_time: number, t: number): boolean =>
          !inFrame(cameras[t]!, roots[p]![t]!, camera, halfY, props.aspect),
      );
      if (off >= 0)
        notes.push({
          beat: props.beat,
          tier: "visual",
          issue: `subject "${actor.name}" leaves the camera frame at t=${roundToThousandths(props.times[off]!)}s (drifts off-screen or behind the camera)`,
          suggestion: `keep "${actor.name}" in shot, widen or re-aim camera "${camera.id}", or restage the action within the frame`,
        });
    });

    for (let i: number = 0; i < props.performers.length; ++i)
      for (let j: number = i + 1; j < props.performers.length; ++j) {
        const merge: number = props.times.findIndex(
          (_time: number, t: number): boolean => {
            const lens: IAutoMovieVector3 = cameras[t]!.position;
            const va: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              roots[i]![t]!,
              lens,
            );
            const vb: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              roots[j]![t]!,
              lens,
            );
            const da: number = AutoMovieEngineVector3.length(va);
            const db: number = AutoMovieEngineVector3.length(vb);
            // Too close to the lens is the framing metric's concern and makes
            // the angular radius degenerate; do not report it twice.
            if (Math.min(da, db) < camera.near) return false;
            const cos: number = Math.min(
              1,
              Math.max(-1, AutoMovieEngineVector3.dot(va, vb) / (da * db)),
            );
            return (
              Math.acos(cos) <
              Math.atan(props.silhouetteRadius / da) +
                Math.atan(props.silhouetteRadius / db)
            );
          },
        );
        if (merge < 0) continue;
        const a: string = props.performers[i]!.name;
        const b: string = props.performers[j]!.name;
        notes.push({
          beat: props.beat,
          tier: "visual",
          issue: `subjects "${a}" and "${b}" merge in silhouette at t=${roundToThousandths(props.times[merge]!)}s (they overlap into one blob from this camera)`,
          suggestion: `separate "${a}" and "${b}" on screen, stagger their depth, re-block, or move the camera off the line that stacks them`,
        });
      }
    return notes;
  }

  /*
   * The note for a contact event that lands outside its target's body radius.
   */
  function missNote(
    beat: string,
    event: IAutoMovieInteractionEvent,
    distance: number,
    contactRadius: number,
  ): IAutoMovieReviewNote {
    return {
      beat,
      tier: "visual",
      issue: `the ${event.kind} at t=${roundToThousandths(event.time)}s lands ${roundToThousandths(distance)}m from "${event.target}", past the ${contactRadius}m body radius, it reads as a miss`,
      suggestion: `align the ${event.kind} with "${event.target}"'s body, retime the reaction or reposition the actor so the contact point meets it`,
    };
  }

  /*
   * A performer's world root at shot time `t`: its clip has advanced `max(0, t -
   * startOffset)`, the convention the beat snapshots use.
   */
  function worldRootAt(performer: IPerformer, t: number): IAutoMovieVector3 {
    return foldRoot(
      performer.node.transform,
      AutoMovieEngineMotionSampling.sampleRoot(
        performer.motion,
        Math.max(0, t - performer.offset),
      ),
    ).translation;
  }

  /*
   * Whether `point` is inside the camera's frustum, near and far included.
   */
  function inFrame(
    resolved: IAutoMovieResolvedCamera,
    point: IAutoMovieVector3,
    camera: IAutoMovieCamera,
    halfY: number,
    aspect: number,
  ): boolean {
    const projected: IInFrameProjected = projectToNdc(
      resolved,
      point,
      halfY,
      aspect,
    );
    if (projected.depth < camera.near || projected.depth > camera.far)
      return false;
    return Math.abs(projected.ndcX) <= 1 && Math.abs(projected.ndcY) <= 1;
  }

  interface ICameraNotesProps {
    beat: string;
    shot: IAutoMovieShot;
    camera: IAutoMovieCamera;
    performers: readonly IPerformer[];
    times: readonly number[];
    aspect: number;
    silhouetteRadius: number;
  }

  interface IInFrameProjected {
    ndcX: number;
    ndcY: number;
    depth: number;
  }

  /*
   * The clip's root at `t`, folded through the node's staged placement.
   */
  function rootVelocityOfWorldRootAt(
    node: IAutoMovieSceneNode,
    clip: IAutoMovieMotion,
    t: number,
  ): IAutoMovieVector3 {
    return foldRoot(node.transform, AutoMovieEngineMotionSampling.sampleRoot(clip, t)).translation;
  }

  /*
   * Difference of the world root over `[t0, t1]`; zero for an empty window.
   */
  function velocityOver(
    node: IAutoMovieSceneNode,
    clip: IAutoMovieMotion,
    t0: number,
    t1: number,
  ): IAutoMovieVector3 {
    const span: number = t1 - t0;
    if (span <= 0) return { x: 0, y: 0, z: 0 };
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(rootVelocityOfWorldRootAt(node, clip, t1), rootVelocityOfWorldRootAt(node, clip, t0)),
      1 / span,
    );
  }

  /*
   * Stamp layers with independently computed binary64 time at the rational rate.
   */
  function frame(
    timeline: IAutoMovieFilmTimeline,
    globalFrame: number,
    layers: IAutoMovieProductionRenderLayer[],
  ): IAutoMovieProductionRenderFrame {
    const frameRate: IAutoMovieProductionFrameRate =
      resolveProductionFrameRate(timeline);
    return {
      globalFrame,
      timelineFrame: globalFrame,
      timeSeconds: (globalFrame * frameRate.denominator) / frameRate.numerator,
      layers,
    };
  }

  /*
   * Original clock tolerance for ordinary numeric plays away from exact seams.
   */
  const TIME_EPSILON: number = 1e-9;

  /*
   * One play of `event` by `entry`, stamped with its projected `globalTime`.
   */
  function placed(
    event: IAutoMovieInteractionEvent,
    entry: IAutoMoviePlaybackEntry,
    globalTime: number,
  ): IAutoMoviePlaybackEvent {
    return {
      ...event,
      entry: entry.entry,
      shot: entry.shot,
      shotTime: event.time,
      globalTime,
    };
  }

  interface ISkeletonRestFramesByNameEntry {
    bone: IAutoMovieBone;
    index: number;
  }

  interface ISkeletonRestFramesExisting {
    bone: IAutoMovieBone;
    index: number;
  }

  interface ISkeletonRestFramesEntry {
    bone: IAutoMovieBone;
    index: number;
  }

  /*
   * Tolerance for containment and support-contact comparisons, in metres.
   */
  const PLACEMENT_EPSILON: number = 1e-9;

  /*
   * A sound prop with the one piece staging it and its measured world occupancy,
   * retained only during this validation call.
   */
  interface IStagedProp {
    /*
     * Borrowed registry spec whose forging and unique staging join passed.
     */
    prop: IAutoMoviePropSpec;

    /*
     * Original registry position used to address every geometry finding.
     */
    index: number;

    /*
     * The unique borrowed set piece placing this spec's model.
     */
    piece: IAutoMovieStageSetPiece;

    /*
     * Admitted occupied environment, or null when no unique in-space join exists.
     */
    located: IAutoMovieBuiltEnvironment | null;

    /*
     * World-axis-aligned box in metres, measured once for all geometry checks.
     */
    occupancy: IAutoMoviePropBox;
  }

  function soundBox(box: IAutoMoviePropBox): boolean {
    return (
      propBoxAxisIsSound(box, "x") &&
      propBoxAxisIsSound(box, "y") &&
      propBoxAxisIsSound(box, "z")
    );
  }

  /*
   * Refuse every declared keep-out volume another staged prop's occupancy enters.
   */
  function validateClearances(
    staged: readonly IStagedProp[],
    out: IAutoMovieViolationAppendSink,
  ): void {
    for (const entry of staged) {
      const declared: readonly IAutoMovieClearanceBox[] | undefined =
        entry.prop.placement?.clearance;
      if (declared === undefined) continue;
      propClearanceBounds({ prop: entry.prop, piece: entry.piece }).forEach(
        (clearance: IAutoMoviePropClearanceBounds, index: number): void => {
          if (!soundBox(declared[index]!)) return;
          for (const candidate of staged)
            if (
              candidate.index !== entry.index &&
              propBoundsOverlap(clearance, candidate.occupancy)
            )
              out.push(
                "range",
                `$input.props[${entry.index}].placement.clearance[${index}]`,
                `clearance "${clearance.id}" intersects staged prop "${candidate.prop.node}"`,
                candidate.prop.node,
              );
        },
      );
    }
  }

  /*
   * Refuse two placed props sharing interior volume without a declared contact.
   */
  function validateOverlaps(
    staged: readonly IStagedProp[],
    out: IAutoMovieViolationAppendSink,
  ): void {
    const contacts: Set<string> = new Set<string>();
    for (const entry of staged)
      for (const relation of entry.prop.placement?.relations ?? [])
        if (relation.target.kind === "prop-affordance")
          contacts.add(pairKey(entry.prop.node, relation.target.prop));
    for (let left: number = 0; left < staged.length; ++left)
      for (let right: number = left + 1; right < staged.length; ++right) {
        const a: IStagedProp = staged[left]!;
        const b: IStagedProp = staged[right]!;
        if (a.prop.placement === undefined || b.prop.placement === undefined)
          continue;
        if (contacts.has(pairKey(a.prop.node, b.prop.node))) continue;
        if (!propBoundsOverlap(a.occupancy, b.occupancy)) continue;
        out.push(
          "range",
          `$input.props[${b.index}].placement.footprint`,
          `staged occupancy overlaps prop "${a.prop.node}", which declares no contact with it`,
          a.prop.node,
        );
      }
  }

  /*
   * Encode the sorted string pair as JSON, preserving symmetry without delimiter
   * collisions in authored ids.
   */
  function pairKey(left: string, right: string): string {
    return JSON.stringify(left < right ? [left, right] : [right, left]);
  }

  /*
   * Judge every `on-support` relation whose face the record can state.
   *
   * Support needs no logical space: a lamp that only says which table top it
   * stands on has named a face, and that face is measurable whether or not the
   * lamp also says which room it is in. Each relation is judged on its own, so a
   * plank across two tables answers for both of them. A relation whose host is
   * not itself soundly staged, one citing a face the record cannot state, and a
   * prop citing itself, which the registry gate already refuses by name, are
   * passed over rather than measured twice or guessed at.
   */
  function validateSupports(
    staged: readonly IStagedProp[],
    environments: ReadonlyMap<string, IAutoMovieBuiltEnvironment>,
    out: IAutoMovieViolationAppendSink,
  ): void {
    const hosts: Map<string, IStagedProp> = new Map(
      staged.map((entry: IStagedProp): [string, IStagedProp] => [
        entry.prop.node,
        entry,
      ]),
    );
    for (const entry of staged)
      (entry.prop.placement?.relations ?? []).forEach(
        (relation: IAutoMoviePropRelation, index: number): void => {
          const target: IAutoMoviePropRelation["target"] = relation.target;
          if (relation.kind !== "on-support") return;
          if (target.kind !== "surface" && target.kind !== "prop-affordance")
            return;
          if (
            target.kind === "prop-affordance" &&
            target.prop === entry.prop.node
          )
            return;
          const host: IStagedProp | undefined =
            target.kind === "prop-affordance"
              ? hosts.get(target.prop)
              : undefined;
          const environment: IAutoMovieBuiltEnvironment | undefined =
            target.kind === "surface"
              ? environments.get(target.environment)
              : undefined;
          const face: IAutoMoviePropSupportFace | null = propSupportFace({
            target,
            environments: environment === undefined ? [] : [environment],
            props: host === undefined ? [] : [host.prop],
            set: host === undefined ? [] : [host.piece],
          });
          if (face === null) return;
          const gap: number | null = propSupportGap({
            face,
            bounds: entry.occupancy,
          });
          const path: string =
            `$input.props[${entry.index}].placement.relations[${index}].target.` +
            (target.kind === "surface" ? "surface" : "affordance");
          const label: string =
            target.kind === "surface"
              ? `support surface "${target.surface}"`
              : `prop "${target.prop}" affordance "${target.affordance}"`;
          if (gap === null)
            out.push(
              "range",
              path,
              `staged occupancy does not stand over ${label}`,
              target.kind === "surface" ? target.surface : target.affordance,
            );
          else if (gap < -PLACEMENT_EPSILON)
            out.push("range", path, `staged occupancy sinks into ${label}`, gap);
          else if (gap > PLACEMENT_EPSILON)
            out.push(
              "range",
              path,
              `staged occupancy floats above ${label}`,
              gap,
            );
        },
      );
  }

  /*
   * The environment a prop's geometry is judged against.
   *
   * The occupied space answers first, because that is the prop's own statement of
   * where it is. A prop that names no space but cites one building anyway (a leaf
   * that only declares which opening it fills) is still judged there: refusing to
   * measure it would let the strongest claim a prop can make, that it fits a
   * passage, go unchecked because a weaker one was left out.
   */
  function judgedEnvironment(
    entry: IStagedProp,
    relations: readonly IAutoMoviePropRelation[],
    environments: ReadonlyMap<string, IAutoMovieBuiltEnvironment>,
  ): IAutoMovieBuiltEnvironment | null {
    if (entry.located !== null) return entry.located;
    const cited: Set<string> = new Set<string>();
    for (const relation of relations)
      if (relation.target.kind !== "prop-affordance")
        cited.add(relation.target.environment);
    if (cited.size !== 1) return null;
    return environments.get([...cited][0]!) ?? null;
  }

  /*
   * Containment, opening fit, and passage intrusion for one located prop.
   */
  function validateOccupancy(
    entry: IStagedProp,
    environment: IAutoMovieBuiltEnvironment,
    out: IAutoMovieViolationAppendSink,
    blocked: (bounds: IAutoMoviePropBox) => IAutoMoviePassageBlockage[],
  ): void {
    const path: string = `$input.props[${entry.index}]`;
    const bounds: IAutoMoviePropBox = entry.occupancy;
    const filled: Set<string> = new Set<string>();
    entry.prop.placement!.relations.forEach(
      (relation: IAutoMoviePropRelation, index: number): void => {
        const rp: string = `${path}.placement.relations[${index}]`;
        const target: IAutoMoviePropRelation["target"] = relation.target;
        if (
          relation.kind === "in-space" &&
          target.kind === "space" &&
          target.environment === environment.id
        ) {
          if (
            !environment.spaces.some(
              (space: IAutoMovieBuiltSpace): boolean => space.id === target.space,
            )
          )
            return;
          if (
            !propSpaceContainsBounds({ environment, space: target.space, bounds })
          )
            out.push(
              "range",
              `${rp}.target.space`,
              `staged occupancy leaves logical space "${target.space}"`,
              target.space,
            );
          return;
        }
        if (relation.kind !== "fill-opening" || target.kind !== "opening") return;
        if (target.environment !== environment.id) return;
        filled.add(target.opening);
        const reveal: IAutoMoviePropBox | null = openingFillBounds(
          environment,
          target.opening,
        );
        if (reveal !== null && !boxContains(reveal, bounds))
          out.push(
            "range",
            `${rp}.target.opening`,
            `staged occupancy does not fit the fill element of opening "${target.opening}"`,
            target.opening,
          );
      },
    );
    for (const blockage of blocked(bounds)) {
      if (blockage.kind === "opening" && filled.has(blockage.id)) continue;
      out.push(
        "range",
        `${path}.placement`,
        `staged occupancy blocks ${blockage.kind} "${blockage.id}"`,
        blockage.id,
      );
    }
  }

  /*
   * Rest-pose world bounds of the element filling an opening, or `null` when the
   * opening is an open cut, its fill draws no model held by the record, or the
   * fill's parent chain is missing or cyclic. First declarations win for
   * duplicate ids, as validation refuses the duplicate on its own path.
   */
  function openingFillBounds(
    environment: IAutoMovieBuiltEnvironment,
    id: string,
  ): IAutoMoviePropBox | null {
    const opening: IAutoMovieBuiltOpening | undefined = environment.openings.find(
      (candidate: IAutoMovieBuiltOpening): boolean => candidate.id === id,
    );
    const fill: string | null = opening?.fill ?? null;
    if (fill === null) return null;
    const element: IAutoMovieBuiltElement | undefined = environment.elements.find(
      (candidate: IAutoMovieBuiltElement): boolean => candidate.id === fill,
    );
    const model: IAutoMovieModel | undefined =
      element === undefined || element.model === null
        ? undefined
        : environment.models.find(
            (candidate: IAutoMovieModel): boolean =>
              candidate.id === element.model,
          );
    if (model === undefined) return null;
    const matrix: number[] | null = builtElementRestMatrices(environment)(fill);
    return matrix === null
      ? null
      : unionSubjectBoxes(AutoMovieEngineBuiltEnvironment.placedPartBoxes(model, matrix));
  }

  function boxContains(
    outer: IAutoMoviePropBox,
    inner: IAutoMoviePropBox,
  ): boolean {
    return (["x", "y", "z"] as const).every(
      (axis: "x" | "y" | "z"): boolean =>
        inner.min[axis] >= outer.min[axis] - PLACEMENT_EPSILON &&
        inner.max[axis] <= outer.max[axis] + PLACEMENT_EPSILON,
    );
  }

  /*
   * A borrowed registry record and its original authored diagnostic position.
   */
  interface IIndexed<Value> {
    /*
     * Borrowed record from the registry bucket.
     */
    value: Value;

    /*
     * Original declaration position named by duplicate and relation findings.
     */
    index: number;
  }

  type Environments = ReadonlyMap<
    string,
    readonly IIndexed<IAutoMovieBuiltEnvironment>[]
  >;

  type Props = ReadonlyMap<string, readonly IIndexed<IAutoMoviePropSpec>[]>;

  type GeometryEntry = [
    {
      /*
       * Every registry entry in declaration order, with what the registry gate
       * resolved for it.
       */
      entries: readonly {
        /*
         * The registry's prop.
         */
        prop: IAutoMoviePropSpec;

        /*
         * Its index in the registry, for violation paths.
         */
        index: number;

        /*
         * The one set piece staging it, or `undefined` when zero or several do.
         */
        piece: IAutoMovieStageSetPiece | undefined;

        /*
         * Whether `forgeProp` accepted it.
         */
        forged: boolean;

        /*
         * Whether its node is declared once.
         */
        unique: boolean;

        /*
         * The uniquely declared environment of its `in-space` target, or `null`.
         */
        located: IAutoMovieBuiltEnvironment | null;
      }[];

      /*
       * Built environments by id, holding only ids declared exactly once.
       */
      environments: ReadonlyMap<string, IAutoMovieBuiltEnvironment>;

      /*
       * Collector the violations are appended to.
       */
      out: IAutoMovieViolationCollector;
    },
  ][0]["entries"][number];

  type BuildingTarget = Exclude<
    IAutoMoviePropRelationTarget,
    IAutoMoviePropRelationTargetPropAffordance
  >;

  /*
   * Which target kinds each relation kind accepts.
   */
  const RELATION_TARGETS: Readonly<
    Record<
      IAutoMoviePropRelation["kind"],
      readonly IAutoMoviePropRelationTarget["kind"][]
    >
  > = {
    "in-space": ["space"],
    "on-support": ["surface", "prop-affordance"],
    "against-boundary": ["boundary"],
    "fill-opening": ["opening"],
    attached: ["element", "prop-affordance"],
    suspended: ["element", "prop-affordance"],
  };

  /*
   * How a building target kind is named in a refusal.
   */
  const BUILDING_TARGET_LABELS: Readonly<Record<BuildingTarget["kind"], string>> =
    {
      space: "logical space",
      element: "building element",
      boundary: "boundary",
      opening: "opening",
      surface: "support surface",
    };

  /*
   * The environment a prop's `in-space` relation names, when declared exactly
   * once.
   */
  function locatedEnvironment(
    prop: IAutoMoviePropSpec,
    unique: ReadonlyMap<string, IAutoMovieBuiltEnvironment>,
  ): IAutoMovieBuiltEnvironment | null {
    for (const relation of prop.placement?.relations ?? [])
      if (relation.kind === "in-space" && relation.target.kind === "space")
        return unique.get(relation.target.environment) ?? null;
    return null;
  }

  /*
   * The relation, box and clearance-id rules of one placement.
   */
  function validatePlacement(
    entry: IIndexed<IAutoMoviePropSpec>,
    environments: Environments,
    unique: ReadonlyMap<string, IAutoMovieBuiltEnvironment>,
    props: Props,
    out: IAutoMovieViolationCollector,
  ): void {
    const prop: IAutoMoviePropSpec = entry.value;
    const path: string = `$input.props[${entry.index}]`;
    const placement: NonNullable<IAutoMoviePropSpec["placement"]> =
      prop.placement!;
    const located: IAutoMovieBuiltEnvironment | null = locatedEnvironment(
      prop,
      unique,
    );
    const seen: Set<string> = new Set<string>();
    let spaces: number = 0;
    let openings: number = 0;

    placement.relations.forEach(
      (relation: IAutoMoviePropRelation, index: number): void => {
        const rp: string = `${path}.placement.relations[${index}]`;
        const key: string = relationKey(relation);
        if (seen.has(key))
          out.push(
            "type",
            rp,
            `relation "${relation.kind}" is declared twice for the same target`,
            key,
          );
        seen.add(key);
        if (relation.kind === "in-space" && ++spaces > 1)
          out.push(
            "type",
            `${rp}.kind`,
            "a prop occupies at most one logical space",
            relation.kind,
          );
        if (relation.kind === "fill-opening" && ++openings > 1)
          out.push(
            "type",
            `${rp}.kind`,
            "a prop fills at most one opening",
            relation.kind,
          );
        if (!RELATION_TARGETS[relation.kind].includes(relation.target.kind)) {
          out.push(
            "type",
            `${rp}.target.kind`,
            `relation "${relation.kind}" does not accept a "${relation.target.kind}" target`,
            relation.target.kind,
          );
          return;
        }
        const target: IAutoMoviePropRelationTarget = relation.target;
        if (target.kind !== "prop-affordance") {
          validateBuildingTarget(target, rp, environments, out);
          if (located !== null && target.environment !== located.id)
            out.push(
              "type",
              `${rp}.target.environment`,
              `relation environment "${target.environment}" differs from occupied space environment "${located.id}"`,
              target.environment,
            );
          return;
        }
        const matches: readonly IIndexed<IAutoMoviePropSpec>[] =
          props.get(target.prop) ?? [];
        validatePropAffordanceTarget(
          { relation, target, path: rp, node: prop.node, matches },
          out,
        );
        if (matches.length !== 1 || located === null) return;
        const supporting: IAutoMovieBuiltEnvironment | null = locatedEnvironment(
          matches[0]!.value,
          unique,
        );
        if (supporting !== null && supporting.id !== located.id)
          out.push(
            "type",
            `${rp}.target.prop`,
            `prop "${target.prop}" occupies environment "${supporting.id}" instead of "${located.id}"`,
            target.prop,
          );
      },
    );

    if (placement.footprint !== null)
      validateBox(placement.footprint, `${path}.placement.footprint`, out);
    const ids: Set<string> = new Set<string>();
    placement.clearance.forEach(
      (clearance: IAutoMovieClearanceBox, index: number): void => {
        const cp: string = `${path}.placement.clearance[${index}]`;
        if (ids.has(clearance.id))
          out.push(
            "type",
            `${cp}.id`,
            `clearance id "${clearance.id}" is duplicated`,
            clearance.id,
          );
        ids.add(clearance.id);
        validateBox(clearance, cp, out);
      },
    );
  }

  /*
   * Gate a relation that cites the architecture graph.
   */
  function validateBuildingTarget(
    target: BuildingTarget,
    rp: string,
    environments: Environments,
    out: IAutoMovieViolationCollector,
  ): void {
    const matches: readonly IIndexed<IAutoMovieBuiltEnvironment>[] =
      environments.get(target.environment) ?? [];
    if (matches.length !== 1) {
      out.push(
        "type",
        `${rp}.target.environment`,
        matches.length === 0
          ? `built environment "${target.environment}" does not resolve`
          : `built environment "${target.environment}" is ambiguous`,
        target.environment,
      );
      return;
    }
    const environment: IAutoMovieBuiltEnvironment = matches[0]!.value;
    const id: string = targetId(target);
    const declared: boolean =
      target.kind === "space"
        ? environment.spaces.some(
            (item: IAutoMovieBuiltEnvironment["spaces"][number]): boolean =>
              item.id === id,
          )
        : target.kind === "element"
          ? environment.elements.some(
              (item: IAutoMovieBuiltEnvironment["elements"][number]): boolean =>
                item.id === id,
            )
          : target.kind === "boundary"
            ? environment.boundaries.some(
                (
                  item: IAutoMovieBuiltEnvironment["boundaries"][number],
                ): boolean => item.id === id,
              )
            : target.kind === "opening"
              ? environment.openings.some(
                  (
                    item: IAutoMovieBuiltEnvironment["openings"][number],
                  ): boolean => item.id === id,
                )
              : environment.surfaces.some(
                  (
                    item: IAutoMovieBuiltEnvironment["surfaces"][number],
                  ): boolean => item.surface.id === id,
                );
    if (!declared)
      out.push(
        "type",
        `${rp}.target.${target.kind}`,
        `${BUILDING_TARGET_LABELS[target.kind]} "${id}" does not resolve`,
        id,
      );
  }

  /*
   * JSON-encode the relation kind and its closed target fields without delimiter
   * ambiguity in authored string identities.
   */
  function relationKey(relation: IAutoMoviePropRelation): string {
    const target: IAutoMoviePropRelationTarget = relation.target;
    return JSON.stringify(
      target.kind === "prop-affordance"
        ? [relation.kind, target.kind, target.prop, target.affordance]
        : [relation.kind, target.kind, target.environment, targetId(target)],
    );
  }

  function targetId(target: BuildingTarget): string {
    switch (target.kind) {
      case "space":
        return target.space;
      case "element":
        return target.element;
      case "boundary":
        return target.boundary;
      case "opening":
        return target.opening;
      case "surface":
        return target.surface;
    }
  }

  /*
   * Report every axis of a declared box that is not a positive extent.
   */
  function validateBox(
    box: IAutoMoviePropBox,
    path: string,
    out: IAutoMovieViolationCollector,
  ): void {
    for (const axis of ["x", "y", "z"] as const)
      if (!propBoxAxisIsSound(box, axis))
        out.push(
          "range",
          `${path}.${axis}`,
          `${axis} bounds must have min < max`,
          { min: box.min[axis], max: box.max[axis] },
        );
  }

  /*
   * Group values by key, keeping each value's declaration index.
   */
  function indexBy<Value>(
    values: readonly Value[],
    key: (value: Value) => string,
  ): Map<string, IIndexed<Value>[]> {
    const indexed: Map<string, IIndexed<Value>[]> = new Map();
    values.forEach((value: Value, index: number): void => {
      const id: string = key(value);
      const matches: IIndexed<Value>[] | undefined = indexed.get(id);
      if (matches === undefined) indexed.set(id, [{ value, index }]);
      else matches.push({ value, index });
    });
    return indexed;
  }

  /*
   * Report every declaration of an id after its first.
   */
  function reportDuplicates<Value>(
    indexed: ReadonlyMap<string, readonly IIndexed<Value>[]>,
    path: string,
    field: string,
    label: string,
    out: IAutoMovieViolationCollector,
  ): void {
    for (const [id, matches] of indexed)
      for (const match of matches.slice(1))
        out.push(
          "type",
          `${path}[${match.index}].${field}`,
          `${label} "${id}" is duplicated`,
          id,
        );
  }

  /*
   * Deep-copy response data with object keys in code-unit order.
   */
  function canonicalAdviceValue(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(canonicalAdviceValue);
    if (typeof value !== "object" || value === null) return value;
    const record: Record<string, unknown> = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(record)
        .sort(AutoMovieEngineText.compareCodeUnits)
        .map((key: string): [string, unknown] => [
          key,
          canonicalAdviceValue(record[key]),
        ]),
    );
  }

  /*
   * One returned event sample: a contract event id and its claimed time.
   */
  type IEventSample = IAutoMovieShotProgram["eventSamples"][number];

  /*
   * Compare one independently measured persisted identity.
   */
  function equal(path: string, saved: unknown, current: unknown): void {
    if (saved !== current)
      throw new Error(`take-provenance: ${path} changed since save`);
  }

  /*
   * Match an independently measured ledger by stable key and compare values.
   */
  function ledger<Key extends string, Value extends string>(
    path: string,
    saved: readonly Record<Key | Value, string>[],
    current: readonly Record<Key | Value, string>[],
    key: Key,
    value: Value,
  ): void {
    const measured: Map<string, string> = new Map();
    for (const row of current) {
      const address: string = row[key];
      if (measured.has(address))
        throw new Error(
          `take-provenance: current ${path} duplicate "${address}"`,
        );
      measured.set(address, row[value]);
    }
    for (const row of saved) {
      const address: string = row[key];
      if (!measured.has(address))
        throw new Error(`take-provenance: ${path} missing "${address}"`);
      equal(`${path}[${address}].${value}`, row[value], measured.get(address));
      measured.delete(address);
    }
    const added: string | undefined = measured.keys().next().value;
    if (added !== undefined)
      throw new Error(`take-provenance: ${path} added "${added}"`);
  }

  /*
   * One take's input to the evaluator.
   */
  type IEvaluation = [IAutoMovieCameraClearanceEvaluation][0];

  /*
   * One obstacle's world box at one instant, as the evaluator reads it.
   */
  type IObstacleState = IEvaluation["samples"][number]["obstacles"][number];

  /*
   * A staged node with its measured bound.
   */
  interface IMeasuredObstacle {
    /*
     * The staged node.
     */
    node: IAutoMovieScene["nodes"][number];

    /*
     * World box of a node nothing animates, fixed for the whole shot.
     */
    bounds: IAutoMovieSubjectBox | null;

    /*
     * Model-space radius holding the model in any pose, for a moving node.
     */
    radius: number;
  }

  /*
   * One camera that plays in the shot and declares a clearance envelope.
   */
  interface ITake {
    /*
     * The staged camera, with its envelope.
     */
    camera: IAutoMovieCamera;

    /*
     * Index of the camera in the staged scene, for violation paths.
     */
    index: number;

    /*
     * The take's camera clip, or null for a locked-off camera.
     */
    motion: IAutoMovieShot["cameraMotion"];
  }

  /*
   * Validate and bound every staged node once, pushing a refusal for each node
   * whose model is absent, invalid, empty or unboundable.
   */
  function measureObstacles(props: IMeasureObstaclesProps): IMeasuredObstacle[] {
    const models: Map<string, IAutoMovieModel> = new Map(
      props.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
        model.id,
        model,
      ]),
    );
    const animated: Set<string> = new Set(Object.keys(props.motions));
    for (const clip of props.objectMotions)
      for (const track of clip.tracks)
        if (track.channel.kind === "node") animated.add(track.channel.node);

    const measured: IMeasuredObstacle[] = [];
    props.scene.nodes.forEach(
      (node: IAutoMovieScene["nodes"][number], index: number): void => {
        const model: IAutoMovieModel | undefined = models.get(node.model);
        const path: string = `$staged.scene.nodes[${index}].model`;
        if (model === undefined) {
          props.out.push(
            "type",
            path,
            `camera clearance cannot measure current obstacle "${node.id}" because model "${node.model}" is absent or has no geometry`,
            node.model,
          );
          return;
        }
        let extent: IMeasureObstaclesExtent | null;
        let radius: number = 0;
        try {
          const validation: IAutoMovieValidation = AutoMovieEngineValidation.validateModel({
            model,
          });
          if (validation.success === false) {
            const first: (typeof validation.violations)[number] =
              validation.violations[0]!;
            throw new Error(
              `model contract fails at ${first.path}: ${first.expected}`,
            );
          }
          extent = computeModelRestExtent(model);
          if (extent !== null && animated.has(node.id))
            radius = cameraClearanceDeformationRadius(model, extent);
        } catch (error) {
          props.out.push(
            "type",
            path,
            `camera clearance cannot derive a conservative current bound for obstacle "${node.id}": ${safeThrownDescription(error)}`,
            node.model,
          );
          return;
        }
        if (extent === null) {
          props.out.push(
            "type",
            path,
            `camera clearance cannot measure current obstacle "${node.id}" because model "${node.model}" is absent or has no geometry`,
            node.model,
          );
          return;
        }
        measured.push({
          node,
          bounds: animated.has(node.id)
            ? null
            : nodeSubjectBox(node.transform, extent),
          radius,
        });
      },
    );
    return measured;
  }

  /*
   * The box around a moving node's current root that holds its deformation radius
   * scaled by its largest absolute scale component.
   */
  function movingBounds(
    obstacle: IMeasuredObstacle,
    actorMotion: IAutoMovieMotion | undefined,
    sampled: Map<string, IAutoMovieSampledChannel>,
    seconds: number,
  ): IAutoMovieSubjectBox {
    const node: IAutoMovieScene["nodes"][number] = obstacle.node;
    const base: IAutoMovieTransform =
      actorMotion === undefined
        ? node.transform
        : foldRoot(
            node.transform,
            AutoMovieEngineMotionSampling.sampleRoot(actorMotion, seconds),
          );
    const translation: number[] | undefined = sampled.get(
      AutoMovieEngineResolve.channelKey({ kind: "node", node: node.id, path: "translation" }),
    )?.value;
    const scale: number[] | undefined = sampled.get(
      AutoMovieEngineResolve.channelKey({ kind: "node", node: node.id, path: "scale" }),
    )?.value;
    const center: IAutoMovieVector3 =
      translation === undefined
        ? base.translation
        : { x: translation[0]!, y: translation[1]!, z: translation[2]! };
    const factor: number =
      scale === undefined
        ? Math.max(
            Math.abs(base.scale.x),
            Math.abs(base.scale.y),
            Math.abs(base.scale.z),
          )
        : Math.max(Math.abs(scale[0]!), Math.abs(scale[1]!), Math.abs(scale[2]!));
    const radius: number = obstacle.radius * factor;
    return {
      min: { x: center.x - radius, y: center.y - radius, z: center.z - radius },
      max: { x: center.x + radius, y: center.y + radius, z: center.z + radius },
    };
  }

  /*
   * Address a take whose clock or evaluation threw.
   */
  function refuseEvaluation(
    out: IAutoMovieViolationAppendSink,
    take: ITake,
    error: unknown,
  ): void {
    return out.push(
      "range",
      `$staged.scene.cameras[${take.index}].clearance`,
      `camera clearance could not evaluate its fixed-clock input: ${safeThrownDescription(error)}`,
      take.camera.clearance,
    );
  }

  /*
   * Describe a thrown value without letting a hostile coercion escape.
   */
  function safeThrownDescription(error: unknown): string {
    try {
      return String(error);
    } catch {
      return "an uninspectable thrown value";
    }
  }

  interface IMeasureObstaclesProps {
    scene: IAutoMovieScene;
    motions: Readonly<Record<string, IAutoMovieMotion>>;
    objectMotions: readonly IAutoMovieClip[];
    models: readonly IAutoMovieModel[];
    out: IAutoMovieViolationAppendSink;
  }

  interface IMeasureObstaclesExtent {
    min: IAutoMovieVector3;
    max: IAutoMovieVector3;
  }

  /*
   * Reject an inverted box.
   */
  function assertBox(
    box: IAutoMovieEvaluateCameraClearanceBox,
    path: string,
  ): void {
    if (box.min.x > box.max.x || box.min.y > box.max.y || box.min.z > box.max.z)
      throw new Error(`${path} minimum must not exceed maximum`);
  }

  /*
   * The smallest box holding both endpoint boxes of one obstacle.
   */
  function unionBoxes(
    first: IAutoMovieEvaluateCameraClearanceBox,
    second: IAutoMovieEvaluateCameraClearanceBox,
  ): IAutoMovieEvaluateCameraClearanceBox {
    return {
      min: {
        x: Math.min(first.min.x, second.min.x),
        y: Math.min(first.min.y, second.min.y),
        z: Math.min(first.min.z, second.min.z),
      },
      max: {
        x: Math.max(first.max.x, second.max.x),
        y: Math.max(first.max.y, second.max.y),
        z: Math.max(first.max.z, second.max.z),
      },
    };
  }

  /*
   * Grow a box by a radius on every side, the box a sphere centre must enter to
   * touch it; this over-covers the rounded corners, which keeps it conservative.
   */
  function inflateBox(
    box: IAutoMovieEvaluateCameraClearanceBox,
    radius: number,
  ): IAutoMovieEvaluateCameraClearanceBox {
    return {
      min: {
        x: box.min.x - radius,
        y: box.min.y - radius,
        z: box.min.z - radius,
      },
      max: {
        x: box.max.x + radius,
        y: box.max.y + radius,
        z: box.max.z + radius,
      },
    };
  }

  /*
   * Inclusive segment/box slab test. Equality is collision: a camera body that
   * merely touches a wall or support has no physical clearance.
   */
  function segmentIntersectsBox(
    start: IAutoMovieVector3,
    end: IAutoMovieVector3,
    box: IAutoMovieEvaluateCameraClearanceBox,
  ): boolean {
    return (
      clipAxisAlignedInterval(["x", "y", "z"], start, end, box, {
        vector: "endpoint",
        limit: 1,
        parallelTolerance: 0,
        parallelEquality: true,
        acceptsTouch: true,
      }) !== null
    );
  }

  /*
   * Camera-local sphere centre carried into one resolved camera state.
   */
  function sphereCenter(
    transform: IAutoMovieTransform,
    center: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      transform.translation,
      AutoMovieEngineQuaternion.rotateVector(transform.rotation, {
        x: center.x * transform.scale.x,
        y: center.y * transform.scale.y,
        z: center.z * transform.scale.z,
      }),
    );
  }

  /*
   * Extra radius covering the arc a rotated local centre sweeps between two
   * camera states: the sagitta `r(1 - cos(θ/2))` of the shortest-path rotation
   * angle `θ`, which is the largest gap between a constant-speed arc point and
   * the chord point at the same interval fraction.
   */
  function rotationArcMargin(
    first: IAutoMovieTransform,
    second: IAutoMovieTransform,
    center: IAutoMovieVector3,
  ): number {
    const a: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      first.rotation,
    );
    const b: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      second.rotation,
    );
    const dot: number = Math.min(
      1,
      Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w),
    );
    const angle: number = 2 * Math.acos(dot);
    const maximumOffset: number = Math.max(
      AutoMovieEngineVector3.length({
        x: center.x * first.scale.x,
        y: center.y * first.scale.y,
        z: center.z * first.scale.z,
      }),
      AutoMovieEngineVector3.length({
        x: center.x * second.scale.x,
        y: center.y * second.scale.y,
        z: center.z * second.scale.z,
      }),
    );
    return maximumOffset * (1 - Math.cos(angle / 2));
  }

  /*
   * Map a sample's obstacles by id, refusing a repeated id or a bad box.
   */
  function obstaclesByNode(
    sample: IAutoMovieCameraClearanceSample,
    sampleIndex: number,
  ): Map<string, IAutoMovieEvaluateCameraClearanceBox> {
    const result: Map<string, IAutoMovieEvaluateCameraClearanceBox> = new Map();
    sample.obstacles.forEach(
      (
        obstacle: IAutoMovieCameraClearanceObstacleState,
        obstacleIndex: number,
      ): void => {
        if (result.has(obstacle.node))
          throw new Error(
            `$input.samples[${sampleIndex}].obstacles[${obstacleIndex}].node duplicates "${obstacle.node}"`,
          );
        assertBox(
          obstacle.bounds,
          `$input.samples[${sampleIndex}].obstacles[${obstacleIndex}].bounds`,
        );
        result.set(obstacle.node, obstacle.bounds);
      },
    );
    return result;
  }

  /*
   * Largest accepted deviation of a set rotation's length from one.
   */
  const UNIT_QUATERNION_TOLERANCE: number = 1e-6;

  /*
   * A delegated validator's violation with its `$input` root moved to `root`.
   */
  function reRooted(
    item: IAutoMovieConstraintViolation,
    root: string,
  ): IAutoMovieConstraintViolation {
    return {
      ...item,
      path: item.path.replace("$input", root),
    };
  }

  /*
   * Default child frame when the author gives no offset.
   */
  const IDENTITY_OFFSET: IAutoMovieTransform =
    AutoMovieEngineTransform.identity();

  /*
   * A coupled parent's world frame over shot time, null where none moves it.
   */
  type ParentPath = (t: number) => IAutoMovieTransform | null;

  /*
   * The per-node lookups and sinks a follow bake shares within one call.
   */
  interface ICoupleContext {
    /*
     * Scene nodes by id; every coupling parent is one.
     */
    nodes: ReadonlyMap<string, IAutoMovieSceneNode>;

    /*
     * Compiled pose motions by node id; a missing entry holds the rest pose.
     */
    motions: Record<string, IAutoMovieMotion>;

    /*
     * A node's rig, or null when it has none.
     */
    skeleton: (node: string) => IAutoMovieSkeleton | null;

    /*
     * A node's clinical-axis remap; absent, the humanoid table applies.
     */
    jointAxes?: (
      node: string,
    ) => Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> | undefined;

    /*
     * A node's clinical rest-frame remap; absent, the rig's own frames apply.
     */
    restFrames?: (
      node: string,
    ) => Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>> | undefined;

    /*
     * Optional genuine static-rig producer supplied after the owning shot's
     * admission.
     */
    prepareRig?: typeof prepareSkeletonPoseResolution.run;

    /*
     * The shot's length in seconds.
     */
    duration: number;

    /*
     * The baked world path of a parent that is itself coupled, else undefined.
     */
    parentPathOf: (parent: string) => ParentPath | undefined;

    /*
     * Records one baked clip as driving `child`.
     */
    keep: (child: string, clip: IAutoMovieClip) => void;
  }

  function childrenOf(action: IAutoMovieActionCall): string[] {
    return typeof action.actor === "string" ? [action.actor] : action.actor;
  }

  /*
   * Bake one child's per-beat `attachTo` follows and their handoff events. A
   * handoff, the same child attached to two parents over disjoint spans, would
   * otherwise bake two clips with one `attach:<child>` id, an uncommittable
   * duplicate (#989). The child's attachments are processed in start order and
   * repeats suffixed (`attach:<child>:2`, ...), so the first keeps the stable id;
   * runtime authority follows track start and producer order, not the suffix.
   */
  function bakeAttachFollows(
    child: string,
    jobs: readonly IAutoMovieAttachJob[],
    context: ICoupleContext,
    events: IAutoMovieInteractionEvent[],
  ): void {
    const ordered: IAutoMovieAttachJob[] = [...jobs].sort(
      (a: IAutoMovieAttachJob, b: IAutoMovieAttachJob): number =>
        a.action.start - b.action.start,
    );
    ordered.forEach((job: IAutoMovieAttachJob, occurrence: number): void => {
      const parent: string = job.action.parent;
      const end: number =
        job.action.duration === "auto"
          ? context.duration
          : Math.min(job.action.start + job.action.duration, context.duration);
      // The action scan admitted only a staged, rigged parent.
      const baked: IAutoMovieClip = compilePreparedAttach(context, {
        child,
        bone: job.action.bone,
        offset: job.action.offset,
        parentTransform: context.nodes.get(parent)!.transform,
        parentTransformAt: context.parentPathOf(parent),
        parentSkeleton: context.skeleton(parent)!,
        parentMotion: context.motions[parent],
        start: job.action.start,
        duration: end - job.action.start,
        shotDuration: context.duration,
        jointAxes:
          context.jointAxes?.(parent) ?? AutoMovieEngineHumanoidJointAxes,
        restFrames: context.restFrames?.(parent),
      });
      events.push(
        ...handoffEvents(
          child,
          parent,
          job.action.start,
          end,
          job.index,
          handoffVelocities(baked),
        ),
      );
      context.keep(
        child,
        occurrence === 0
          ? baked
          : { ...baked, id: `${baked.id}:${occurrence + 1}` },
      );
    });
  }

  /*
   * Bake one persistent staged mount (#674): the rider descends through
   * compileAttach over the whole shot. Staging validated that the parent
   * is a placed actor; the parent's rig and the saddle bone are validated here.
   */
  function bakeMountFollow(
    mount: IAutoMovieStagedSet.IMount,
    context: ICoupleContext,
    out: IAutoMovieViolationCollector,
  ): void {
    const parent: string = mount.binding.parent;
    const parentRig: IAutoMovieSkeleton | null = context.skeleton(parent);
    if (parentRig === null) {
      out.push(
        "type",
        "$staged.mounts",
        `mount rider "${mount.node}" rides "${parent}", which must be a rigged node to carry a saddle bone`,
        parent,
      );
      return;
    }
    if (
      !parentRig.bones.some(
        (b: IAutoMovieBone): boolean => b.bone === mount.binding.bone,
      )
    ) {
      out.push(
        "type",
        "$staged.mounts",
        `mount bone "${mount.binding.bone}" is not on ${parent}'s skeleton`,
        mount.binding.bone,
      );
      return;
    }
    context.keep(
      mount.node,
      compilePreparedAttach(context, {
        child: mount.node,
        bone: mount.binding.bone,
        parentTransform: context.nodes.get(parent)!.transform,
        parentTransformAt: context.parentPathOf(parent),
        parentSkeleton: parentRig,
        parentMotion: context.motions[parent],
        start: 0,
        duration: context.duration,
        shotDuration: context.duration,
        jointAxes:
          context.jointAxes?.(parent) ?? AutoMovieEngineHumanoidJointAxes,
        restFrames: context.restFrames?.(parent),
      }),
    );
  }

  /*
   * The child's velocity at both ends of one baked follow: the first and last key
   * steps of its translation track.
   *
   * compileAttach keys the follow linearly, so each step's displacement over its
   * span is exactly the clip's velocity inside it. The first step is the hand's
   * motion as it takes the child, which stood still until then; the last is the
   * motion the child leaves the hand with. compileAttach always emits both ends,
   * but a follow of zero duration keys them at one second and has no velocity.
   */
  function handoffVelocities(baked: IAutoMovieClip): AutoMovieEngineFilm.IHandoffVelocities {
    const track: IAutoMovieTrack = baked.tracks.find(
      (candidate: IAutoMovieTrack): boolean =>
        candidate.channel.kind === "node" &&
        candidate.channel.path === "translation",
    )!;
    const last: number = track.times.length - 1;
    if (track.times[last] === track.times[0]) return {};
    return {
      grab: keyStepVelocity(track, 0),
      release: keyStepVelocity(track, last - 1),
    };
  }

  /*
   * The velocity of a linear vector track between key `index` and the next.
   */
  function keyStepVelocity(
    track: IAutoMovieTrack,
    index: number,
  ): IAutoMovieVector3 {
    const seconds: number = track.times[index + 1]! - track.times[index]!;
    const at: number = index * 3;
    return {
      x: (track.values[at + 3]! - track.values[at]!) / seconds,
      y: (track.values[at + 4]! - track.values[at + 1]!) / seconds,
      z: (track.values[at + 5]! - track.values[at + 2]!) / seconds,
    };
  }

  /*
   * Add genuine immutable prerequisites only when the admitted owner explicitly
   * lends their producer.
   */
  function compilePreparedAttach(
    context: ICoupleContext,
    input: Parameters<typeof compileAttach>[0],
  ): IAutoMovieClip {
    if (context.prepareRig !== undefined)
      input.poseResolution = context.prepareRig(
        input.parentSkeleton,
        input.jointAxes,
        input.restFrames,
      );
    return compileAttach(input);
  }

  /*
   * Prior beat state per actor node, read once for every resume step.
   */
  type IPriorActors = ReadonlyMap<string, IAutoMovieBeatEndActorState>;

  /*
   * Carry the prior facts at the opening, except static pins released by an
   * explicitly suspended support.
   */
  function resumeOpeningSnapshot(
    opening: IAutoMovieBeatEndState,
    prior: IPriorActors | null,
    supports: IAutoMovieStagedSetSuccess["supports"],
  ): IAutoMovieBeatEndState {
    if (prior === null) return opening;
    const suspended: Set<string> = new Set(
      (supports ?? []).flatMap(
        (support: NonNullable<typeof supports>[number]): string[] =>
          support.windows[0]!.surfaces.length === 0 ? [support.node] : [],
      ),
    );
    return {
      ...opening,
      actors: opening.actors.map(
        (actor: IAutoMovieBeatEndActorState): IAutoMovieBeatEndActorState => {
          const state: IAutoMovieBeatEndActorState | undefined = prior.get(
            actor.node,
          );
          return state === undefined
            ? actor
            : {
                ...actor,
                gaitPhase: state.gaitPhase,
                gaitPeriod: state.gaitPeriod,
                rootVelocity: structuredClone(state.rootVelocity),
                footPlants: suspended.has(actor.node)
                  ? actor.footPlants
                  : structuredClone(state.footPlants),
                mount: structuredClone(state.mount),
              };
        },
      ),
    };
  }

  /*
   * Resume root placement, facing, and persistent mounts before staging.
   */
  function resumeStage(
    stage: IAutoMovieStage,
    prior: IPriorActors,
  ): IAutoMovieStage {
    return {
      ...stage,
      actors: stage.actors.map(
        (actor: IAutoMovieStageActor): IAutoMovieStageActor => {
          const state: IAutoMovieBeatEndActorState | undefined = prior.get(
            actor.node,
          );
          return state === undefined
            ? actor
            : {
                ...actor,
                position: structuredClone(state.transform.translation),
                facingDeg:
                  (Math.atan2(state.facing.x, state.facing.z) * 180) / Math.PI,
                attach:
                  state.mount === null ? undefined : structuredClone(state.mount),
              };
        },
      ),
    };
  }

  /*
   * Carry prior articulation onto the resumed scene's opening frame.
   */
  function resumePoses(
    staged: IAutoMovieStagedSetSuccess,
    prior: IPriorActors | null,
  ): IAutoMovieStagedSetSuccess {
    if (prior === null) return staged;
    return {
      ...staged,
      scene: {
        ...staged.scene,
        nodes: staged.scene.nodes.map(
          (node: IAutoMovieSceneNode): IAutoMovieSceneNode => {
            const state: IAutoMovieBeatEndActorState | undefined = prior.get(
              node.id,
            );
            return state === undefined
              ? node
              : { ...node, pose: structuredClone(state.pose) };
          },
        ),
      },
    };
  }

  /*
   * Translate one gate's constraint violations into authoring diagnostics.
   */
  function fromViolations(
    phase: "stage" | "blocking" | "performance",
    code: "stage-invalid" | "blocking-invalid" | "performance-invalid",
    violations: readonly IAutoMovieConstraintViolation[],
  ): IAutoMovieAuthoringDiagnostic[] {
    return violations.map(
      (
        violation: IAutoMovieConstraintViolation,
      ): IAutoMovieAuthoringDiagnostic => ({
        code,
        phase,
        path: violation.path,
        fact: `${violation.expected}; received ${JSON.stringify(violation.value)}.`,
        impact: `The ${phase} gate cannot emit a trustworthy registered shot while this constraint is unsatisfied.`,
        recovery: `Correct ${violation.path} according to the stated bound, then compile the same registered export again.`,
        violation,
      }),
    );
  }

  /*
   * Render a thrown value, falling back when its inspection or coercion throws.
   */
  function errorText(error: unknown): string {
    try {
      return error instanceof Error
        ? `${error.name}: ${error.message}`
        : String(error);
    } catch {
      return "an uninspectable thrown value";
    }
  }

  /*
   * The staged lookups and collector one positional target reads.
   */
  type ITargetContext = Pick<
    IAutoMovieEnginePerformShotGateContext,
    | "out"
    | "nodeIds"
    | "nodePositions"
    | "formationPoints"
    | "formationById"
    | "skeleton"
    | "hasActorContext"
    | "targetAt"
  >;

  /*
   * Check the ids a target carries, answering whether resolution may read it.
   */
  function validateTargetIds(
    context: ITargetContext,
    target: IAutoMovieActionTarget,
    path: string,
    label: string,
  ): boolean {
    const out: IAutoMovieViolationAppendItemsSink = context.out;
    const initial: number = out.items.length;
    if (target.kind === "bone") {
      validateBoneTarget(context, target.node, target.bone, path);
      return out.items.length === initial;
    }
    if (target.kind === "group") {
      for (let index: number = 0; index < target.nodes.length; index++) {
        const node: string = target.nodes[index]!;
        if (!context.nodePositions.has(node))
          out.push(
            "type",
            `${path}.nodes[${index}]`,
            `${label} group member "${node}" must name a staged placement; omitting an unplaced member would change the authored group centroid`,
            node,
          );
      }
      if (target.formations === undefined) return out.items.length === initial;
      // A formation id must name a unit this shot compiled; otherwise the group
      // would fall back to its nodes and frame one figure instead of the crowd.
      for (let index: number = 0; index < target.formations.length; index++) {
        const formation: string = target.formations[index]!;
        if (!context.formationById.has(formation))
          out.push(
            "type",
            `${path}.formations[${index}]`,
            `${label} group formation "${formation}" is not one of this shot's compiled formations (${
              context.formationById.size === 0
                ? "none were supplied"
                : [...context.formationById.keys()].join(", ")
            })`,
            formation,
          );
      }
      return out.items.length === initial;
    }
    return true;
  }

  /*
   * Check that a bone target names a rigged staged actor carrying the bone.
   */
  function validateBoneTarget(
    context: ITargetContext,
    node: string,
    bone: string,
    path: string,
  ): void {
    if (!context.nodeIds.has(node)) {
      context.out.push(
        "type",
        `${path}.node`,
        `bone target actor "${node}" must be a staged scene node`,
        node,
      );
      return;
    }
    if (context.hasActorContext !== undefined && !context.hasActorContext(node)) {
      context.out.push(
        "type",
        `${path}.node`,
        `staged bone target actor "${node}" has no actor context`,
        node,
      );
      return;
    }
    const rig: IAutoMovieSkeleton | null = context.skeleton(node);
    if (rig === null)
      context.out.push(
        "type",
        `${path}.bone`,
        `staged bone target actor "${node}" has no rig`,
        bone,
      );
    else if (
      !rig.bones.some(
        (entry: IAutoMovieSkeleton["bones"][number]): boolean =>
          entry.bone === bone,
      )
    )
      context.out.push(
        "type",
        `${path}.bone`,
        `bone "${bone}" is not carried by rigged staged actor "${node}"`,
        bone,
      );
  }

  /*
   * A resolved group node's fixed extent and current placement reader.
   */
  interface IGroupNodeFraming {
    /*
     * The placed node id.
     */
    node: string;
    /*
     * Its model-space rest, rig or stand-in extent.
     */
    extent: IAutoMovieSubjectBox;
    /*
     * Its staged or actor-driven base.
     */
    at: (seconds: number) => IAutoMovieVector3;
  }

  /*
   * Read the actor clip under the staged facing, or null when neither drives
   * actor translation.
   */
  function actorMovementOf(
    props: IActorMovementOfProps,
    node: string,
    point: IAutoMovieVector3,
  ): ((seconds: number) => IAutoMovieVector3) | null {
    const motion: IAutoMovieMotion | undefined = props.motions[node];
    const facing: IAutoMovieQuaternion | undefined = props.rotations.get(node);
    return motion !== undefined && facing !== undefined
      ? animatedBaseAt(point, facing, motion)
      : null;
  }

  interface IActorMovementOfProps {
    motions: Readonly<Record<string, IAutoMovieMotion>>;
    rotations: ReadonlyMap<string, IAutoMovieQuaternion>;
  }

  /*
   * The shot clock and admitted tracks used by practical surface reads.
   */
  type PracticalSurfaceShot = Pick<
    IAutoMovieShot,
    "duration" | "practicalSurfaces"
  >;

  const GAIT_SAMPLES: number = 8 as const;

  const REACT_MAX_DEFLECTION: number = 32 as const;

  const REACT_UNBALANCE_GAIN: number = 1.5 as const;

  const REACT_CHAIN: readonly ["head", "neck", "chest", "spine"] = [
    "head",
    "neck",
    "chest",
    "spine",
  ] as const;

  function assertUniqueActorGaits(
    actor: string,
    gaits: IAutoMovieActorContext["gaits"],
  ): void {
    const seen: Set<string> = new Set<string>();
    for (const gait of gaits) {
      if (seen.has(gait.name))
        throw new Error(`duplicate actor gait name ${actor}.${gait.name}`);
      seen.add(gait.name);
    }
  }

  function fitDeclaredSpan(
    motion: IAutoMovieMotion,
    duration: IAutoMovieActionCall["duration"],
  ): IAutoMovieMotion {
    return duration === "auto"
      ? motion
      : timeScaleMotion(motion, duration / motion.duration);
  }

  function seedRestArticulation(
    motion: IAutoMovieMotion,
    restPose: IAutoMoviePose,
  ): IAutoMovieMotion {
    return {
      ...motion,
      keyframes: motion.keyframes.map(
        (
          keyframe: IAutoMovieKeyframe,
        ): {
          pose: {
            joints: IAutoMovieJointPose[];
            skeleton: string;
            root: IAutoMovieTransform | null;
          };
          time: number;
          expression: IAutoMovieExpression | null;
          easing: AutoMovieEasing;
          bezier: [number, number, number, number] | null;
        } => {
          const driven: Set<AutoMovieHumanoidBone> = new Set(
            keyframe.pose.joints.map(
              (joint: IAutoMovieJointPose): AutoMovieHumanoidBone => joint.bone,
            ),
          );
          return {
            ...keyframe,
            pose: {
              ...keyframe.pose,
              joints: [
                ...keyframe.pose.joints,
                ...restPose.joints
                  .filter(
                    (joint: IAutoMovieJointPose): boolean =>
                      driven.has(joint.bone) === false,
                  )
                  .map(
                    (
                      joint: IAutoMovieJointPose,
                    ): {
                      bone: AutoMovieHumanoidBone;
                      flexion: number | null;
                      abduction: number | null;
                      twist: number | null;
                    } => ({ ...joint }),
                  ),
              ],
            },
          };
        },
      ),
    };
  }

  interface IMakeActorSynthesizerLive {
    contexts: Map<string, IAutoMovieActorContext>;
    nodes: Map<string, IAutoMovieVector3>;
  }

  interface IMakeActorSynthesizerDisplacement {
    groundDistance: number;
    travelDistance: number;
    alreadyThere: boolean;
    verticalOnly: boolean;
  }

  interface IMakeActorSynthesizerExpression {
    preset: AutoMovieExpressionPreset;
    intensity: number;
    blendshapes: null;
  }

  interface IMakeActorSynthesizerForward {
    x: number;
    y: number;
    z: number;
  }

  interface IMakeActorSynthesizerRight {
    x: number;
    y: number;
    z: number;
  }

  interface IMakeActorSynthesizerAway {
    x: number;
    y: number;
    z: number;
  }

  const ROOT_REGIONS: Set<AutoMovieBodyRegion> = new Set<AutoMovieBodyRegion>([
    "lowerBody",
    "fullBody",
  ]);

  /*
   * Boundary-pin width in seconds, greater than the 1e-9 envelope comparison
   * tolerance. Composite interpolation can still ramp over this one-microsecond
   * interval; the constant proves no visual threshold.
   */
  const BOUNDARY_EPSILON: number = 1e-6 as const;

  /*
   * One placed clip, carrying the index of the action that produced it.
   */
  interface IAutoMovieRegionPlacement extends IAutoMoviePlacement {
    /*
     * Index into the action list `compilePerformance` was given.
     */
    action: number;
  }

  /*
   * What one mask trimmed, before the action and actor that own it are known.
   * Stated once, off IAutoMovieMaskedContent, so the three channels cannot
   * be listed differently in the two places that read them.
   */
  type IAutoMovieMaskedChannels = Pick<
    IAutoMovieMaskedContent,
    "bones" | "root" | "expression"
  >;

  /*
   * Whether a mask record carries anything worth reporting.
   */
  function maskedAnything(masked: IAutoMovieMaskedChannels): boolean {
    return masked.bones.length > 0 || masked.root || masked.expression;
  }

  function maskMotionToRegion(
    motion: IAutoMovieMotion,
    region: AutoMovieBodyRegion,
    keepRoot: boolean,
  ): IAutoMovieMaskedChannels & { motion: IAutoMovieMotion } {
    const bones: Set<AutoMovieHumanoidBone> = new Set(bodyRegionBones(region));
    // Expression is FACE content: joints are made disjoint by the bone filter
    // below, but a synthesizer authoring an expression on a non-face clip (a
    // grimace on a fullBody stagger) used to ride through and overlap an emote
    // ungated. Layering resolves expressions last-envelope-wins, so one
    // silently ate the other (#1101). Stripping it here makes the fullBody↔face
    // exemption's disjointness claim true by construction: only the face
    // region's owner speaks for the face.
    const keepExpression: boolean = region === "face";
    const dropped: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
    let droppedRoot: boolean = false;
    let droppedExpression: boolean = false;
    const keyframes: IMaskMotionToRegionKeyframe[] = motion.keyframes.map(
      (
        keyframe: IAutoMovieKeyframe,
      ): {
        expression: IAutoMovieExpression | null;
        pose: {
          root: IAutoMovieTransform | null;
          joints: IAutoMovieJointPose[];
          skeleton: string;
        };
        time: number;
        easing: AutoMovieEasing;
        bezier: [number, number, number, number] | null;
      } => {
        if (!keepRoot && keyframe.pose.root !== null) droppedRoot = true;
        if (!keepExpression && keyframe.expression !== null)
          droppedExpression = true;
        return {
          ...keyframe,
          expression: keepExpression ? keyframe.expression : null,
          pose: {
            ...keyframe.pose,
            root: keepRoot ? keyframe.pose.root : null,
            joints: keyframe.pose.joints.filter(
              (joint: IAutoMovieJointPose): boolean => {
                if (bones.has(joint.bone)) return true;
                dropped.add(joint.bone);
                return false;
              },
            ),
          },
        };
      },
    );
    return {
      motion: { ...motion, keyframes },
      // Sorted so the reported list is stable whatever order the keyframes
      // happened to name the bones in (the engine is deterministic, and its
      // diagnostics are part of that).
      bones: [...dropped].sort(AutoMovieEngineText.compareCodeUnits),
      root: droppedRoot,
      expression: droppedExpression,
    };
  }

  /*
   * Sample each region clip at the union of its keyframe and boundary times, then
   * blend set axes with equal weights. Disjoint axes form a union; overlapping
   * axes take an arithmetic mean. A face clip supplies expression.
   *
   * Before its first frame a clip contributes nothing; after its last frame it
   * keeps only its root, preserving a walk destination while releasing joint and
   * expression claims.
   *
   * Boundary samples narrow preceding/following interpolation ramps to at most
   * BOUNDARY_EPSILON. Expressions interpolate against neutral when one endpoint
   * is absent, using segment easing like pose. These samples shorten transitions
   * rather than making discontinuous envelopes.
   */
  function layerClips(id: string, clips: IAutoMovieMotion[]): IAutoMovieMotion {
    const envelopes: ILayerClipsEnvelope[] = clips.map(
      (
        clip: IAutoMovieMotion,
      ): { clip: IAutoMovieMotion; first: number; last: number } => ({
        clip,
        first: clip.keyframes[0]!.time,
        last: clip.keyframes[clip.keyframes.length - 1]!.time,
      }),
    );
    const timeSet: Set<number> = new Set(
      clips.flatMap((c: IAutoMovieMotion): number[] =>
        c.keyframes.map((k: IAutoMovieKeyframe): number => k.time),
      ),
    );
    const earliest: number = Math.min(
      ...envelopes.map(
        (e: { clip: IAutoMovieMotion; first: number; last: number }): number =>
          e.first,
      ),
    );
    const latest: number = Math.max(
      ...envelopes.map(
        (e: { clip: IAutoMovieMotion; first: number; last: number }): number =>
          e.last,
      ),
    );
    for (const { first, last } of envelopes) {
      if (first - earliest > BOUNDARY_EPSILON)
        timeSet.add(first - BOUNDARY_EPSILON);
      if (latest - last > BOUNDARY_EPSILON) timeSet.add(last + BOUNDARY_EPSILON);
    }
    const times: number[] = [...timeSet].sort(
      (a: number, b: number): number => a - b,
    );
    const keyframes: IAutoMovieKeyframe[] = times.map(
      (
        time: number,
      ): {
        time: number;
        pose: IAutoMoviePose;
        expression: IAutoMovieExpression | null;
        easing: "linear";
        bezier: null;
      } => {
        // An inserted boundary time may fall where NO envelope contributes (all
        // clips rootless and out of span). That instant is honestly rest.
        const samples: ILayerClipsSample[] = [];
        let expression: IAutoMovieExpression | null = null;
        for (const { clip, first, last } of envelopes) {
          if (time < first - 1e-9) continue; // not started: no claim yet
          const s: IAutoMovieMotionSample =
            AutoMovieEngineMotionSampling.sampleMotion(clip, time);
          if (time > last + 1e-9) {
            if (s.pose.root !== null)
              samples.push({
                pose: { skeleton: clip.skeleton, root: s.pose.root, joints: [] },
                weight: 1,
              });
            continue; // ended: the root persists, the joints release
          }
          samples.push({ pose: s.pose, weight: 1 });
          if (s.expression !== null) expression = s.expression;
        }
        return {
          time,
          pose:
            samples.length === 0
              ? { skeleton: clips[0]!.skeleton, root: null, joints: [] }
              : AutoMovieEngineMotionSampling.blendPoses(samples),
          expression,
          easing: "linear",
          bezier: null,
        };
      },
    );
    // A single stride clock survives layering; multiple clock-bearing clips
    // are ambiguous and clear the composite clock, even when clocks agree.
    const cycles: IAutoMovieGaitCycle[] = clips
      .map(
        (clip: IAutoMovieMotion): IAutoMovieGaitCycle | null =>
          clip.gaitCycle ?? null,
      )
      .flatMap((cycle: IAutoMovieGaitCycle | null): IAutoMovieGaitCycle[] =>
        cycle === null ? [] : [cycle],
      );

    return {
      id,
      skeleton: clips[0]!.skeleton,
      duration: times[times.length - 1]!,
      loop: false,
      keyframes,
      gaitCycle: cycles.length === 1 ? cycles[0]! : null,
    };
  }

  /*
   * Hold rest before a late-starting composite, preventing clamp sampling from
   * extending its first pose across the lead-in. Step easing holds rest up to the
   * optional short linear boundary segment.
   *
   * A second rest frame keeps both ends of the long lead-in at null expression.
   * The final linear segment can begin pose and neutral-to-expression
   * interpolation up to one BOUNDARY_EPSILON before authored start; exact onset
   * is not guaranteed.
   */
  function padRestLeadIn(motion: IAutoMovieMotion): IAutoMovieMotion {
    const first: number = motion.keyframes[0]!.time;
    if (first <= 1e-9) return motion;
    function rest(
      time: number,
      easing: IAutoMovieKeyframe["easing"],
    ): IAutoMovieKeyframe {
      return {
        time,
        pose: { skeleton: motion.skeleton, root: null, joints: [] },
        expression: null,
        easing,
        bezier: null,
      };
    }
    return {
      ...motion,
      keyframes: [
        rest(0, "step"),
        ...(first > BOUNDARY_EPSILON
          ? [rest(first - BOUNDARY_EPSILON, "linear")]
          : []),
        ...motion.keyframes,
      ],
    };
  }

  interface ICompilePerformanceLane {
    end: number;
    placements: IAutoMoviePlacement[];
  }

  interface ICompilePerformanceItem {
    start: number;
    motion: IAutoMovieMotion;
  }

  interface IMaskMotionToRegionKeyframePose {
    root: IAutoMovieTransform | null;
    joints: IAutoMovieJointPose[];
    skeleton: string;
  }

  interface ILayerClipsEnvelope {
    clip: IAutoMovieMotion;
    first: number;
    last: number;
  }

  interface ILayerClipsSample {
    pose: IAutoMoviePose;
    weight: number;
  }

  interface IMaskMotionToRegionKeyframe {
    expression: IAutoMovieExpression | null;
    pose: IMaskMotionToRegionKeyframePose;
    time: number;
    easing: AutoMovieEasing;
    bezier: [number, number, number, number] | null;
  }

  interface ICompilePerformanceLaneShape {
    end: number;
    placements: IAutoMoviePlacement[];
  }
}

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
  IAutoMovieCamera,
  IAutoMovieBeatEndActorState,
  IAutoMovieSequenceEntry,
  IAutoMovieLaunchAction,
  IAutoMovieReactAction,
  IAutoMovieShotPerformance,
  IAutoMoviePose,
  IAutoMovieStorySyncPoint,
  IAutoMovieNode,
  IAutoMovieFormationBounds,
  IAutoMoviePerformance,
  AutoMovieBodyRegion,
  AutoMovieGrammarStyleIntent,
  IAutoMovieFormationMotion,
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
  IAutoMovieMountBinding,
  IAutoMovieFilmTimelineSegment,
  IAutoMovieStageActor,
  IAutoMovieCameraClearanceFinding,
  IAutoMovieCameraClearanceSphere,
  IAutoMovieStageCamera,
  IAutoMovieSpace,
  IAutoMovieStageLight,
  IAutoMovieShotSourceOutput,
} from "@automovie/interface";
import type {
  AutoMovieGuidePass,
  IAutoMovieActionSynthesizer,
  IAutoMovieActorContext,
  IAutoMovieActorWorldFrame,
  IAutoMovieAuthoringDiagnostic,
  IAutoMovieBlockedBeat,
  IAutoMovieCameraClearanceEvaluation,
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieCompileCameraClearanceReports,
  IAutoMovieCompileCameraCoverage,
  IAutoMovieCompileCameraMove,
  IAutoMovieCompileDefinedShot,
  IAutoMovieCompileLaunch,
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
  IAutoMovieForgedProp,
  IAutoMovieFormationMemberExtent,
  IAutoMovieFormationSubjectBox,
  IAutoMovieFramedBox,
  IAutoMovieFramedSubject,
  IAutoMovieGrammarDiagnostic,
  IAutoMovieGrammarDiagnosticsToReviewNotes,
  IAutoMovieGrammarInput,
  IAutoMovieGrammarReading,
  IAutoMovieInheritProductionLighting,
  IAutoMovieIntersectsPerspectiveFrustumBox,
  IAutoMovieIntersectsPerspectiveFrustumSegment,
  IAutoMovieIntersectsPerspectiveFrustumSphere,
  IAutoMovieLaunchResult,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieNormalizedGrammarShot,
  IAutoMovieObjectMotionGate,
  IAutoMoviePassageBlockage,
  IAutoMoviePerformShotProps,
  IAutoMoviePerformedShot,
  IAutoMoviePerformedShotSuccess,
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
  IAutoMovieResolvedCamera,
  IAutoMovieReviewVisualRead,
  IAutoMovieSampledChannel,
  IAutoMovieSectionPlane,
  IAutoMovieSequence,
  IAutoMovieShotContractSubjectReader,
  IAutoMovieShotDefinition,
  IAutoMovieStagedSet,
  IAutoMovieStagedSetSuccess,
  IAutoMovieStoryInterval,
  IAutoMovieStorySyncOutcome,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieValidatePropPlacements,
  IAutoMovieViolationCollector,
  IAutoMovieCameraCoverageEntry,
  IAutoMovieCameraFrameEntry,
  IAutoMovieBallisticSolution,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieTrim,
  IAutoMovieClipChannelGate,
  IAutoMovieChannel,
  IAutoMovieProfileApplication,
  IAutoMovieResolveViolation,
  IAutoMovieViolationAppendShotGateSink,
  IAutoMovieClassifyLocomoteGroundDisplacement,
  IAutoMoviePerformedShotFailure,
  IAutoMovieFootfall,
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
  IAutoMovieFog,
  IAutoMovieMedium,
  IAutoMovieAttachment,
  IAutoMovieAttachJob,
  IAutoMovieGait,
  IAutoMovieLookAtAction,
  IAutoMovieYawPitch,
  IAutoMovieKeyframe,
  IAutoMovieRecoilPush,
  IAutoMovieMaskedContent,
  IAutoMoviePlacement,
} from "@automovie/interface";

import type { AutoMovieEngineFilmTypes } from "./AutoMovieEngineFilmTypes";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";

import { adjacentFloat64 } from "../math/internal/adjacentFloat64";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { overflowsBinary64 } from "../math/internal/overflowsBinary64";
import { sampleTimes } from "../motion/internal/sampleTimes";
import { AutoMovieEngineFramingHeightFraction } from "./AutoMovieEngineFramingHeightFraction";
import { AutoMovieEngineFramingAimFraction } from "./AutoMovieEngineFramingAimFraction";
import { ease } from "../motion/internal/ease";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";

import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineResolve } from "../resolve/AutoMovieEngineResolve";

import { modelRestPartsExtent } from "./internal/modelRestPartsExtent";
import { modelRestParts } from "./internal/modelRestParts";

import { AutoMovieEnginePopulationFormation } from "../populationRuntime/AutoMovieEnginePopulationFormation";
import { checkCutPropContinuity } from "./internal/checkCutPropContinuity";

import { AutoMovieEngineValidation } from "../validation/AutoMovieEngineValidation";

import { productionRuntimeModelId } from "../model/internal/productionRuntimeModelId";
import { AutoMovieEngineMinMeasuredSubjectHeight } from "./AutoMovieEngineMinMeasuredSubjectHeight";
import { AutoMovieEngineDefaultSubjectHeight } from "./AutoMovieEngineDefaultSubjectHeight";
import { midpoint } from "../math/internal/midpoint";
import { pushViolation } from "../validation/internal/pushViolation";
import { describeInvalidValue } from "../validation/internal/describeInvalidValue";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";

import { classifyLocomoteGroundDisplacement } from "../motion/internal/classifyLocomoteGroundDisplacement";
import { AutoMovieEnginePositionalTargetShape } from "../perform/AutoMovieEnginePositionalTargetShape";

import { roundToThousandths } from "../math/internal/roundToThousandths";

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

import { exactPlaybackHardCut } from "./internal/exactPlaybackHardCut";
import { AutoMovieEngineDefaultKeypointBones } from "./AutoMovieEngineDefaultKeypointBones";
import { resolvePose } from "../kinematics/internal/resolvePose";
import { prepareStageNodeClaim } from "./staging/internal/prepareStageNodeClaim";
import { admitStageCast } from "./staging/internal/admitStageCast";
import { admitStageSupport } from "./staging/internal/admitStageSupport";
import { resolveStagedFog } from "./staging/internal/resolveStagedFog";
import { resolveStagedMedium } from "./staging/internal/resolveStagedMedium";
import { validateStageCamera } from "./staging/internal/validateStageCamera";
import { resolveAttachment } from "../kinematics/internal/resolveAttachment";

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

import { sequenceMotion } from "../motion/internal/sequenceMotion";
import { arrangeMotion } from "../motion/internal/arrangeMotion";
import { AutoMovieEngineBuiltEnvironmentWorkflow } from "../architecture/AutoMovieEngineBuiltEnvironmentWorkflow";
import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";
import { AutoMovieEngineAir } from "../physics/AutoMovieEngineAir";
import { BACK } from "./internal/BACK";
import { BOX_EDGES } from "./internal/BOX_EDGES";
import { DEFAULT_ASPECT } from "./internal/DEFAULT_ASPECT";
import { DEFAULT_CONTACT_RADIUS } from "./internal/DEFAULT_CONTACT_RADIUS";
import { DEFAULT_MINIMUM_CUT_ANGLE_DEGREES } from "./internal/DEFAULT_MINIMUM_CUT_ANGLE_DEGREES";
import { DEFAULT_REESTABLISH_DISTANCE } from "./internal/DEFAULT_REESTABLISH_DISTANCE";
import { DEFAULT_SAMPLE_RATE } from "./internal/DEFAULT_SAMPLE_RATE";
import { DEFAULT_SILHOUETTE_RADIUS } from "./internal/DEFAULT_SILHOUETTE_RADIUS";
import { EMITTER_FORWARD } from "./internal/EMITTER_FORWARD";
import { EVENT_KIND_ORDER } from "./internal/EVENT_KIND_ORDER";
import type { Environments } from "./internal/Environments";
import { FALLBACK_FRAME_RATE } from "./internal/FALLBACK_FRAME_RATE";
import { GAIT_SAMPLES } from "./internal/GAIT_SAMPLES";
import type { GeometryEntry } from "./internal/GeometryEntry";
import type { IAutoMovieMaskedChannels } from "./internal/IAutoMovieMaskedChannels";
import type { IAutoMovieRegionPlacement } from "./internal/IAutoMovieRegionPlacement";
import type { IBuiltShot } from "./internal/IBuiltShot";
import type { ICameraOutcome } from "./internal/ICameraOutcome";
import type { ICompileCameraMovePrevious } from "./internal/ICompileCameraMovePrevious";
import type { ICompilePerformanceItem } from "./internal/ICompilePerformanceItem";
import type { ICompilePerformanceLane } from "./internal/ICompilePerformanceLane";
import type { ICompilePerformanceLaneShape } from "./internal/ICompilePerformanceLaneShape";
import type { IComputeModelRestExtentYExtent } from "./internal/IComputeModelRestExtentYExtent";
import type { ICoupleContext } from "./internal/ICoupleContext";
import { IDENTITY_OFFSET } from "./internal/IDENTITY_OFFSET";
import type { IEvaluation } from "./internal/IEvaluation";
import type { IFormationMemberExtent } from "./internal/IFormationMemberExtent";
import type { IGroupNodeFraming } from "./internal/IGroupNodeFraming";
import type { IIndexed } from "./internal/IIndexed";
import type { IKey } from "./internal/IKey";
import type { IMakeActorSynthesizerAway } from "./internal/IMakeActorSynthesizerAway";
import type { IMakeActorSynthesizerDisplacement } from "./internal/IMakeActorSynthesizerDisplacement";
import type { IMakeActorSynthesizerExpression } from "./internal/IMakeActorSynthesizerExpression";
import type { IMakeActorSynthesizerForward } from "./internal/IMakeActorSynthesizerForward";
import type { IMakeActorSynthesizerLive } from "./internal/IMakeActorSynthesizerLive";
import type { IMakeActorSynthesizerRight } from "./internal/IMakeActorSynthesizerRight";
import type { IMeasuredObstacle } from "./internal/IMeasuredObstacle";
import type { IMotionTakeCurrent } from "./internal/IMotionTakeCurrent";
import type { IObstacleState } from "./internal/IObstacleState";
import type { IPerformShotCameras } from "./internal/IPerformShotCameras";
import type { IPerformShotLaunched } from "./internal/IPerformShotLaunched";
import type { IPerformanceEntry } from "./internal/IPerformanceEntry";
import type { IPerformer } from "./internal/IPerformer";
import type { IPreparePlaybackTimelineExisting } from "./internal/IPreparePlaybackTimelineExisting";
import type { IPreparePlaybackTimelineFound } from "./internal/IPreparePlaybackTimelineFound";
import type { IPreparePlaybackTimelineShotByIdEntry } from "./internal/IPreparePlaybackTimelineShotByIdEntry";
import type { IPriorActors } from "./internal/IPriorActors";
import type { IPropAnchorFrameAnchor } from "./internal/IPropAnchorFrameAnchor";
import type { IRealizeShotContractSample } from "./internal/IRealizeShotContractSample";
import type { IRealizeShotContractSamplesEntry } from "./internal/IRealizeShotContractSamplesEntry";
import type { IResolveBeatSnapshotExisting } from "./internal/IResolveBeatSnapshotExisting";
import type { IResolveBeatSnapshotMotionByIdEntry } from "./internal/IResolveBeatSnapshotMotionByIdEntry";
import type { IResolveBeatSnapshotResolveContext } from "./internal/IResolveBeatSnapshotResolveContext";
import type { IResolveMotionTakeAnchorSelection } from "./internal/IResolveMotionTakeAnchorSelection";
import type { IResolvePoseKeypointsProjected } from "./internal/IResolvePoseKeypointsProjected";
import type { ISequenceEditorialMarkerTimelineProps } from "./internal/ISequenceEditorialMarkerTimelineProps";
import type { IStateOutcome } from "./internal/IStateOutcome";
import type { IStorySyncEntry } from "./internal/IStorySyncEntry";
import type { ITake } from "./internal/ITake";
import { ORBIT_DEGREES } from "./internal/ORBIT_DEGREES";
import { PUSH_IN_FROM } from "./internal/PUSH_IN_FROM";
import { PUSH_IN_TO } from "./internal/PUSH_IN_TO";
import type { ParentPath } from "./internal/ParentPath";
import type { Props } from "./internal/Props";
import { REACT_CHAIN } from "./internal/REACT_CHAIN";
import { REACT_MAX_DEFLECTION } from "./internal/REACT_MAX_DEFLECTION";
import { REACT_UNBALANCE_GAIN } from "./internal/REACT_UNBALANCE_GAIN";
import { ROOT_REGIONS } from "./internal/ROOT_REGIONS";
import type { RequiredEvent } from "./internal/RequiredEvent";
import { SAME_INSTANT } from "./internal/SAME_INSTANT";
import { SPOT_FORWARD } from "./internal/SPOT_FORWARD";
import { STEP_SECONDS } from "./internal/STEP_SECONDS";
import { STILL_SPEED } from "./internal/STILL_SPEED";
import type { ShotSizeOf } from "./internal/ShotSizeOf";
import { TIME_EPSILON } from "./internal/TIME_EPSILON";
import { TRUCK_DISTANCE } from "./internal/TRUCK_DISTANCE";
import { UNIT_QUATERNION_TOLERANCE } from "./internal/UNIT_QUATERNION_TOLERANCE";
import { UP } from "./internal/UP";
import { WHIP_SECONDS } from "./internal/WHIP_SECONDS";
import { WHOLE_DELIVERY_CROP } from "./internal/WHOLE_DELIVERY_CROP";
import { actorAt } from "./internal/actorAt";
import { actorMovementOf } from "./internal/actorMovementOf";
import { assertGrammarPositive } from "./internal/assertGrammarPositive";
import { assertUniqueActorGaits } from "./internal/assertUniqueActorGaits";
import { authoredRotationCriticalTimes } from "./internal/authoredRotationCriticalTimes";
import { bakeAttachFollows } from "./internal/bakeAttachFollows";
import { bakeMountFollow } from "./internal/bakeMountFollow";
import { bakedTransformFromChannels } from "./internal/bakedTransformFromChannels";
import { blockBeat } from "./internal/blockBeat";
import { cameraClearanceSampleTimes } from "./internal/cameraClearanceSampleTimes";
import { cameraNotes } from "./internal/cameraNotes";
import { childrenOf } from "./internal/childrenOf";
import { claimKey } from "./internal/claimKey";
import { compactFormationPasses } from "./internal/compactFormationPasses";
import { compilePerformShotCameras } from "./internal/compilePerformShotCameras";
import { compilePerformShotLaunches } from "./internal/compilePerformShotLaunches";
import { createPropPassageBlocker } from "./internal/createPropPassageBlocker";
import { createShotContractSubjectReader } from "./internal/createShotContractSubjectReader";
import { elementFrame } from "./internal/elementFrame";
import { equal } from "./internal/equal";
import { errorText } from "./internal/errorText";
import { evaluateShotPredicate } from "./internal/evaluateShotPredicate";
import { eventTimeKey } from "./internal/eventTimeKey";
import { facePlane } from "./internal/facePlane";
import { file } from "./internal/file";
import { firstActor } from "./internal/firstActor";
import { fitDeclaredSpan } from "./internal/fitDeclaredSpan";
import { frame } from "./internal/frame";
import { frameKeyTimes } from "./internal/frameKeyTimes";
import { fromViolations } from "./internal/fromViolations";
import { frustumCorners } from "./internal/frustumCorners";
import { gateArticulation } from "./internal/gateArticulation";
import { gateImportedAppearance } from "./internal/gateImportedAppearance";
import { gatePerformShotActions } from "./internal/gatePerformShotActions";
import { gatePerformShotBlocking } from "./internal/gatePerformShotBlocking";
import { gatePerformShotCamera } from "./internal/gatePerformShotCamera";
import { gatePerformShotFrameOverlaps } from "./internal/gatePerformShotFrameOverlaps";
import { gatePerformShotRegionOverlaps } from "./internal/gatePerformShotRegionOverlaps";
import { greatestCommonDivisor } from "./internal/greatestCommonDivisor";
import { heroesMaterialized } from "./internal/heroesMaterialized";
import { identifier } from "./internal/identifier";
import { indexBy } from "./internal/indexBy";
import { inflateBox } from "./internal/inflateBox";
import { inspectGrammarCut } from "./internal/inspectGrammarCut";
import { inspectShotSize } from "./internal/inspectShotSize";
import { invalid } from "./internal/invalid";
import { layerClips } from "./internal/layerClips";
import { ledger } from "./internal/ledger";
import { localSegmentMeetsPerspectiveFrustum } from "./internal/localSegmentMeetsPerspectiveFrustum";
import { locatedEnvironment } from "./internal/locatedEnvironment";
import { maskMotionToRegion } from "./internal/maskMotionToRegion";
import { maskedAnything } from "./internal/maskedAnything";
import { measureObstacles } from "./internal/measureObstacles";
import { memoizedShotSize } from "./internal/memoizedShotSize";
import { missNote } from "./internal/missNote";
import { movingBounds } from "./internal/movingBounds";
import { normalizeGrammarShot } from "./internal/normalizeGrammarShot";
import { object } from "./internal/object";
import { obstaclesByNode } from "./internal/obstaclesByNode";
import { padRestLeadIn } from "./internal/padRestLeadIn";
import { pinned } from "./internal/pinned";
import { placed } from "./internal/placed";
import { plantPerformShotStanceFeet } from "./internal/plantPerformShotStanceFeet";
import { playbackSampleAt } from "./internal/playbackSampleAt";
import { practicalPropWorld } from "./internal/practicalPropWorld";
import { practicalTrack } from "./internal/practicalTrack";
import { properties } from "./internal/properties";
import { provider } from "./internal/provider";
import { reRooted } from "./internal/reRooted";
import { refuseEvaluation } from "./internal/refuseEvaluation";
import { refuseUnbendableArm } from "./internal/refuseUnbendableArm";
import { reportDuplicates } from "./internal/reportDuplicates";
import { resolveProductionLighting } from "./internal/resolveProductionLighting";
import { resolvedPerformShotPoint } from "./internal/resolvedPerformShotPoint";
import { resumeOpeningSnapshot } from "./internal/resumeOpeningSnapshot";
import { resumePoses } from "./internal/resumePoses";
import { resumeStage } from "./internal/resumeStage";
import { resumesShot } from "./internal/resumesShot";
import { rotationArcMargin } from "./internal/rotationArcMargin";
import { samePose } from "./internal/samePose";
import { scenePlacements } from "./internal/scenePlacements";
import { seconds } from "./internal/seconds";
import { seed } from "./internal/seed";
import { seedRestArticulation } from "./internal/seedRestArticulation";
import { segmentIntersectsBox } from "./internal/segmentIntersectsBox";
import { segmentMeetsBox } from "./internal/segmentMeetsBox";
import { skeletonRestFrames } from "./internal/skeletonRestFrames";
import { sphereCenter } from "./internal/sphereCenter";
import { transformOf } from "./internal/transformOf";
import { translatedNodes } from "./internal/translatedNodes";
import { unionBoxes } from "./internal/unionBoxes";
import { uniqueRows } from "./internal/uniqueRows";
import { validatePlacement } from "./internal/validatePlacement";
import { validatePropPlacementGeometry } from "./internal/validatePropPlacementGeometry";
import { validatePropSupportCycles } from "./internal/validatePropSupportCycles";
import { validateShotPhysicsAdvice } from "./internal/validateShotPhysicsAdvice";
import { validateShotProgramContract } from "./internal/validateShotProgramContract";
import { validateTargetIds } from "./internal/validateTargetIds";
import { worldRootAt } from "./internal/worldRootAt";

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
        ? AutoMovieEngineAir.solveMovingLaunch(
            props.origin,
            (flight: number): IAutoMovieVector3 =>
              targetAt(action.start + flight),
            action.speed,
            gravity,
            arc,
          )
        : AutoMovieEngineAir.solveBallisticLaunch(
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
    const clip: IAutoMovieClip = AutoMovieEngineAir.projectileTrajectory(
      action.projectile,
      projectile,
      solution.hitTime,
      props.fps,
    );
    const landing: IAutoMovieProjectileState = AutoMovieEngineAir.projectileAt(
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
}

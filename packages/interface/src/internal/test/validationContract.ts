import type {
  IAutoMovieActingRhythmError,
  IAutoMovieArchetypeError,
  IAutoMovieAuthoringDiagnostic,
  IAutoMovieBuiltRoute,
  IAutoMovieBuiltRouteDimensionError,
  IAutoMovieBuiltRouteUnreachable,
  IAutoMovieCameraError,
  IAutoMovieCaptureClockError,
  IAutoMovieCaptureObservationError,
  IAutoMovieCollisionError,
  IAutoMovieConicApproximation,
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieConstructionSharedLoop,
  IAutoMovieCut,
  IAutoMovieError,
  IAutoMovieErrorBase,
  IAutoMovieGeometryError,
  IAutoMovieInspectionError,
  IAutoMovieInspectionCameraRecordError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieLoftViewSource,
  IAutoMovieMotionError,
  IAutoMoviePhysicalCoupledTargetError,
  IAutoMoviePhysicalPlaybackError,
  IAutoMovieProductionCheckValidation,
  IAutoMovieRecoveryError,
  IAutoMovieRetainedRootError,
  IAutoMovieRouteAttempt,
  IAutoMovieRouteError,
  IAutoMovieScheduleCallbackError,
  IAutoMovieScheduleError,
  IAutoMovieSemanticMaskError,
  IAutoMovieSolidMeshPlan,
  IAutoMovieSolidMeshPlanPartitionError,
  IAutoMovieSweptCapsuleCollision,
  IAutoMovieTrajectoryIntegrationError,
  IAutoMovieResult,
  IAutoMovieViewOutline,
} from "../../index";

interface IRequested {
  readonly seconds: number;
}

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
  ? true
  : false;

type Result = IAutoMovieResult<IRequested, IAutoMovieMotionError>;
type WithNullFallback = IAutoMovieResult<IRequested, IAutoMovieMotionError, null>;
type DomainError =
  | IAutoMovieActingRhythmError
  | IAutoMovieArchetypeError
  | IAutoMovieAuthoringDiagnostic
  | IAutoMovieCameraError
  | IAutoMovieCollisionError
  | IAutoMovieConstraintError
  | IAutoMovieGeometryError
  | IAutoMovieInspectionError
  | IAutoMovieMotionError
  | IAutoMoviePhysicalCoupledTargetError
  | IAutoMoviePhysicalPlaybackError
  | IAutoMovieRecoveryError
  | IAutoMovieRouteError
  | IAutoMovieScheduleCallbackError
  | IAutoMovieScheduleError
  | IAutoMovieSemanticMaskError
  | IAutoMovieTrajectoryIntegrationError;

/** Verify the public result branches and finding discriminants. */
export type ValidationContract = readonly [
  Assert<Equal<IAutoMovieError, DomainError>>,
  Assert<Equal<keyof IAutoMovieError.Mapper, IAutoMovieError["domain"]>>,
  Assert<Equal<IAutoMovieError.Mapper["authoring"], IAutoMovieAuthoringDiagnostic>>,
  Assert<Equal<IAutoMovieError.Mapper["physical-coupled-target"], IAutoMoviePhysicalCoupledTargetError>>,
  Assert<Equal<IAutoMovieError.Mapper["physical-playback"], IAutoMoviePhysicalPlaybackError>>,
  Assert<Equal<IAutoMovieError.Mapper["schedule"], IAutoMovieScheduleError | IAutoMovieScheduleCallbackError>>,
  Assert<Equal<IAutoMovieError.Mapper["semantic-mask"], IAutoMovieSemanticMaskError>>,
  Assert<Equal<IAutoMovieError.Mapper["trajectory-integration"], IAutoMovieTrajectoryIntegrationError>>,
  Assert<Equal<IAutoMovieSemanticMaskError["kind"],
    "unsupported" | "invalid" | "digest-mismatch" | "capacity" | "duplicate-identity"
  >>,
  Assert<Equal<IAutoMovieErrorBase<"outside", "arbitrary"> extends IAutoMovieError ? true : false, false>>,
  Assert<Equal<IAutoMovieErrorBase<"motion", "parameter"> extends IAutoMovieError ? true : false, false>>,
  Assert<Equal<Extract<IAutoMovieResult<IRequested>, { success: false }>["errors"], readonly IAutoMovieError[]>>,
  Assert<Equal<Extract<Result, { success: true }>["value"], IRequested>>,
  Assert<Equal<Extract<Result, { success: true }>, IAutoMovieResult.ISuccess<IRequested, IAutoMovieMotionError>>>,
  Assert<Equal<Extract<Result, { success: false }>, IAutoMovieResult.IFailure<IRequested, IAutoMovieMotionError>>>,
  Assert<Equal<Extract<Result, { success: true }>["warnings"], readonly IAutoMovieMotionError[] | undefined>>,
  Assert<Equal<"errors" extends keyof Extract<Result, { success: true }> ? true : false, false>>,
  Assert<Equal<"data" extends keyof Result ? true : false, false>>,
  Assert<Equal<"reason" extends keyof Extract<Result, { success: false }> ? true : false, false>>,
  Assert<Equal<Extract<Result, { success: false }>["value"], IRequested>>,
  Assert<Equal<Omit<Extract<Result, { success: false }>, "value"> extends Result ? true : false, false>>,
  Assert<Equal<Extract<Result, { success: false }>["errors"], readonly IAutoMovieMotionError[]>>,
  Assert<Equal<Extract<WithNullFallback, { success: true }>["value"], IRequested>>,
  Assert<Equal<Extract<WithNullFallback, { success: false }>, IAutoMovieResult.IFailure<null, IAutoMovieMotionError>>>,
  Assert<Equal<"fallback" extends keyof Extract<WithNullFallback, { success: false }> ? true : false, false>>,
  Assert<Equal<Extract<Result, { success: false }>["warnings"], readonly IAutoMovieMotionError[] | undefined>>,
  Assert<Equal<Exclude<Extract<IAutoMovieCut, { success: true }>["value"], null>, IAutoMovieCut.IData>>,
  Assert<Equal<
    Extract<IAutoMovieBuiltRoute.IResult, { success: true }>["value"],
    IAutoMovieRouteAttempt.IComplete<IAutoMovieBuiltRoute.IRoute>
  >>,
  Assert<Equal<
    Extract<IAutoMovieBuiltRoute.IResult, { success: false }>["value"],
    IAutoMovieRouteAttempt.IFallback<IAutoMovieBuiltRoute.IRoute>
  >>,
  Assert<Equal<IAutoMovieBuiltRoute.IResult["value"], IAutoMovieBuiltRoute.IRouteAttempt>>,
  Assert<Equal<
    Extract<IAutoMovieSweptCapsuleCollision.IResult, { success: true }>["value"],
    IAutoMovieSweptCapsuleCollision.IClear | IAutoMovieSweptCapsuleCollision.ISampled
  >>,
  Assert<Equal<
    Extract<IAutoMovieSweptCapsuleCollision.IResult, { success: false }>["value"],
    IAutoMovieSweptCapsuleCollision.IDeferred
  >>,
  Assert<Equal<
    Extract<IAutoMovieConicApproximation.IResult, { success: true }>["value"],
    Extract<IAutoMovieConicApproximation.IResult, { success: false }>["value"]
  >>,
  Assert<Equal<Extract<IAutoMovieBuiltRoute.IError, { domain: "constraint" }>, IAutoMovieBuiltRouteDimensionError>>,
  Assert<Equal<Extract<IAutoMovieBuiltRoute.IError, { kind: "unreachable" }>, IAutoMovieBuiltRouteUnreachable>>,
  Assert<Equal<IAutoMovieConstraintValidation["value"], null>>,
  Assert<Equal<Extract<IAutoMovieConstraintValidation, { success: false }>["errors"], readonly IAutoMovieConstraintError[]>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "motion" }>, IAutoMovieMotionError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "archetype" }>, IAutoMovieArchetypeError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "constraint" }>, IAutoMovieConstraintError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "geometry" }>, IAutoMovieGeometryError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "recovery" }>, IAutoMovieRecoveryError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "route" }>, IAutoMovieRouteError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "camera" }>, IAutoMovieCameraError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "rhythm" }>, IAutoMovieActingRhythmError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "inspection" }>, IAutoMovieInspectionError>>,
  Assert<Equal<Extract<WithNullFallback, { success: false }>["warnings"], readonly IAutoMovieMotionError[] | undefined>>,
  Assert<Result extends IAutoMovieProductionCheckValidation.IResult ? true : false>,
  Assert<WithNullFallback extends IAutoMovieProductionCheckValidation.IResult ? true : false>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "motion" }>["performer"], string>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "archetype" }>["archetype"], string>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "constraint" }>["node"], string | undefined>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "camera" }>["shot"], string>>,
  Assert<Equal<IAutoMovieError.Mapper["rhythm"]["span"], IAutoMovieInspectionDiagnostics.IInterval>>,
  Assert<Equal<IAutoMovieError.Mapper["camera"]["span"], IAutoMovieInspectionDiagnostics.IInterval | undefined>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "route" }>["kind"], "cramped" | "lowHeadroom" | "offFloor" | "unavailable" | "unreachable">>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "inspection" }>["kind"],
    | "camera-record"
    | "view-request"
    | "near-clip"
    | "near-surface"
    | "frame-edge"
    | "placed-pixels"
    | "capture-record"
    | "retained-root"
    | "retained-frame"
    | "delivery-decode">>,
  Assert<Equal<Extract<IAutoMovieInspectionError, IAutoMovieInspectionCameraRecordError>["kind"], "camera-record">>,
  Assert<Equal<Extract<IAutoMovieInspectionError, IAutoMovieCaptureClockError>["type"], "clock">>,
  Assert<Equal<Extract<IAutoMovieInspectionError, IAutoMovieCaptureObservationError>["cause"], "missing" | "unfinished" | "malformed">>,
  Assert<Equal<Extract<IAutoMovieInspectionError, IAutoMovieRetainedRootError>["detail"], IAutoMovieRetainedRootError["detail"]>>,
  Assert<Equal<Extract<IAutoMovieViewOutline.IResult, { success: false }>["errors"], readonly IAutoMovieViewOutline.IError[]>>,
  Assert<Equal<Extract<IAutoMovieLoftViewSource.IResult, { success: true }>["value"], IAutoMovieLoftViewSource.ISource>>,
  Assert<Equal<Extract<IAutoMovieSolidMeshPlan.IError, { type: "partition" }>, IAutoMovieSolidMeshPlanPartitionError>>,
  Assert<Equal<Exclude<Extract<IAutoMovieConstructionSharedLoop.IResult, { success: true }>["value"], null>, IAutoMovieConstructionSharedLoop.IPrepared>>,
];

import type {
  IAutoMovieActingRhythmError,
  IAutoMovieArchetypeError,
  IAutoMovieBuiltRoute,
  IAutoMovieBuiltRouteDimensionError,
  IAutoMovieBuiltRouteUnreachable,
  IAutoMovieCameraError,
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieConstructionSharedLoop,
  IAutoMovieCut,
  IAutoMovieError,
  IAutoMovieErrorBase,
  IAutoMovieGeometryError,
  IAutoMovieInspectionError,
  IAutoMovieLoftViewSource,
  IAutoMovieMotionError,
  IAutoMovieProductionCheckValidation,
  IAutoMovieRecoveryError,
  IAutoMovieRouteError,
  IAutoMovieSolidMeshPlan,
  IAutoMovieSolidMeshPlanPartitionError,
  IAutoMovieSweptCapsuleCollision,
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
type WithAttempt =
  | IAutoMovieResult.ISuccess<IRequested, IAutoMovieMotionError>
  | IAutoMovieResult.IFailure<IRequested | null, IAutoMovieMotionError>;
type DomainError =
  | IAutoMovieActingRhythmError
  | IAutoMovieArchetypeError
  | IAutoMovieCameraError
  | IAutoMovieConstraintError
  | IAutoMovieGeometryError
  | IAutoMovieInspectionError
  | IAutoMovieMotionError
  | IAutoMovieRecoveryError
  | IAutoMovieRouteError
  | IAutoMovieSweptCapsuleCollision.IError;

/** Verify the public result branches and finding discriminants. */
export type ValidationContract = readonly [
  Assert<Equal<IAutoMovieError, DomainError>>,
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
  Assert<Equal<Extract<WithAttempt, { success: false }>["value"], IRequested | null>>,
  Assert<Equal<Extract<WithAttempt, { success: false }>["errors"], readonly IAutoMovieMotionError[]>>,
  Assert<Equal<Extract<Result, { success: false }>["warnings"], readonly IAutoMovieMotionError[] | undefined>>,
  Assert<Equal<Extract<IAutoMovieCut, { success: true }>["value"], IAutoMovieCut.IData>>,
  Assert<Equal<Extract<IAutoMovieBuiltRoute.IResult, { success: true }>["value"], IAutoMovieBuiltRoute.IRoute>>,
  Assert<Equal<Extract<IAutoMovieBuiltRoute.IResult, { success: false }>["value"], IAutoMovieBuiltRoute.IRouteAttempt>>,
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
  Assert<Equal<Extract<WithAttempt, { success: false }>["warnings"], readonly IAutoMovieMotionError[] | undefined>>,
  Assert<Result extends IAutoMovieProductionCheckValidation.IResult ? true : false>,
  Assert<WithAttempt extends IAutoMovieProductionCheckValidation.IResult ? true : false>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "motion" }>["performer"], string>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "archetype" }>["archetype"], string>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "constraint" }>["node"], string | undefined>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "camera" }>["shot"], string>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "rhythm" }>["span"], readonly [number, number]>>,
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
  Assert<Equal<IAutoMovieInspectionError<"camera-record">["kind"], "camera-record">>,
  Assert<Equal<Extract<IAutoMovieViewOutline.IResult, { success: false }>["errors"], readonly IAutoMovieViewOutline.IError[]>>,
  Assert<Equal<Extract<IAutoMovieLoftViewSource.IResult, { success: true }>["value"], IAutoMovieLoftViewSource.ISource>>,
  Assert<Equal<Extract<IAutoMovieSolidMeshPlan.IError, { type: "partition" }>, IAutoMovieSolidMeshPlanPartitionError>>,
  Assert<Equal<Extract<IAutoMovieConstructionSharedLoop.IResult, { success: true }>["value"], IAutoMovieConstructionSharedLoop.IPrepared>>,
];

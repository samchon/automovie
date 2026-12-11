import type {
  IAutoMovieActingRhythmError,
  IAutoMovieArchetypeError,
  IAutoMovieBuiltRoute,
  IAutoMovieBuiltRouteDimensionError,
  IAutoMovieBuiltRouteUnreachable,
  IAutoMovieCameraError,
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieCut,
  IAutoMovieError,
  IAutoMovieErrorBase,
  IAutoMovieInspectionError,
  IAutoMovieMotionError,
  IAutoMovieProductionCheckValidation,
  IAutoMovieRouteError,
  IAutoMovieValidation,
} from "../../index";

interface IRequested {
  readonly seconds: number;
}

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
  ? true
  : false;

type Result = IAutoMovieValidation<IRequested, IAutoMovieMotionError>;
type WithFallback = IAutoMovieValidation<
  IRequested,
  IAutoMovieMotionError,
  IRequested
>;
type DomainError =
  | IAutoMovieActingRhythmError
  | IAutoMovieArchetypeError
  | IAutoMovieCameraError
  | IAutoMovieConstraintError
  | IAutoMovieInspectionError
  | IAutoMovieMotionError
  | IAutoMovieRouteError;

/** Verify the public success, fallback and finding discriminants. */
export type ValidationContract = readonly [
  Assert<Equal<IAutoMovieError, DomainError>>,
  Assert<Equal<IAutoMovieErrorBase<"outside", "arbitrary"> extends IAutoMovieError ? true : false, false>>,
  Assert<Equal<IAutoMovieErrorBase<"motion", "parameter"> extends IAutoMovieError ? true : false, false>>,
  Assert<Equal<Extract<IAutoMovieValidation<IRequested>, { success: false }>["errors"], readonly IAutoMovieError[]>>,
  Assert<Equal<Extract<Result, { success: true }>["data"], IRequested>>,
  Assert<Equal<"data" extends keyof Extract<Result, { success: false }> ? true : false, false>>,
  Assert<Equal<Extract<Result, { success: false }>["errors"], readonly IAutoMovieMotionError[]>>,
  Assert<Equal<Extract<WithFallback, { success: false }>["data"], IRequested>>,
  Assert<Equal<Extract<WithFallback, { success: false }>["errors"], readonly IAutoMovieMotionError[]>>,
  Assert<Equal<Extract<Result, { success: false }>["warnings"], readonly IAutoMovieMotionError[] | undefined>>,
  Assert<Equal<Extract<IAutoMovieCut, { success: true }>["data"], IAutoMovieCut.IData>>,
  Assert<Equal<Extract<IAutoMovieBuiltRoute.IResult, { success: true }>["data"], IAutoMovieBuiltRoute.IRoute>>,
  Assert<Equal<"data" extends keyof Extract<IAutoMovieBuiltRoute.IResult, { success: false }> ? true : false, false>>,
  Assert<Equal<Extract<IAutoMovieBuiltRoute.IError, { domain: "constraint" }>, IAutoMovieBuiltRouteDimensionError>>,
  Assert<Equal<Extract<IAutoMovieBuiltRoute.IError, { kind: "unreachable" }>, IAutoMovieBuiltRouteUnreachable>>,
  Assert<Equal<Extract<IAutoMovieConstraintValidation, { success: true }>["data"], undefined>>,
  Assert<Equal<Extract<IAutoMovieConstraintValidation, { success: false }>["errors"], readonly IAutoMovieConstraintError[]>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "motion" }>, IAutoMovieMotionError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "archetype" }>, IAutoMovieArchetypeError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "constraint" }>, IAutoMovieConstraintError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "route" }>, IAutoMovieRouteError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "camera" }>, IAutoMovieCameraError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "rhythm" }>, IAutoMovieActingRhythmError>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "inspection" }>, IAutoMovieInspectionError>>,
  Assert<Equal<Extract<WithFallback, { success: false }>["warnings"], readonly IAutoMovieMotionError[] | undefined>>,
  Assert<Result extends IAutoMovieProductionCheckValidation.IResult ? true : false>,
  Assert<WithFallback extends IAutoMovieProductionCheckValidation.IResult ? true : false>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "motion" }>["performer"], string>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "archetype" }>["archetype"], string>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "constraint" }>["node"], string | undefined>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "camera" }>["shot"], string>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "rhythm" }>["span"], readonly [number, number]>>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "route" }>["kind"], "cramped" | "lowHeadroom" | "offFloor" | "unavailable" | "unreachable">>,
  Assert<Equal<Extract<IAutoMovieError, { domain: "inspection" }>["kind"], "camera-record" | "view-request">>,
  Assert<Equal<IAutoMovieInspectionError<"camera-record">["kind"], "camera-record">>,
];

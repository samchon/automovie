import type {
  IAutoMovieConstraintError,
  IAutoMovieErrorRange,
  IAutoMovieResult,
} from "@automovie/interface";

/** A named physical or numeric constraint reported by an engine kernel. */
export interface IAutoMovieEngineKernelError<Cause extends string = string>
  extends IAutoMovieConstraintError {
  /** The condition diagnosed by the kernel. */
  readonly cause: Cause;

  /** The kernel's addressed input or measured axis. */
  readonly axis: string;

  /** The observed input or computed measurement. */
  readonly value: number;

  /** The numeric repair range when the operation can provide one. */
  readonly feasible: IAutoMovieErrorRange | null;
}

/** Public results from engine kernels with named constraints. */
export namespace IAutoMovieEngineKernelError {
  /** A prepared kernel value or explicit absence with its diagnosed errors. */
  export type IResult<T, Cause extends string> =
    | IAutoMovieResult.ISuccess<T, IAutoMovieEngineKernelError<Cause>>
    | IAutoMovieResult.IFailure<null, IAutoMovieEngineKernelError<Cause>>;
}

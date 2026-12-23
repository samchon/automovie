import type {
  IAutoMovieConstraintError,
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidSurface,
  IAutoMovieMotionMoved,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "..";

/**
 * Level rectangular shallow-water pool preparation for spray, wake and ocean fields.
 *
 * @todo Waits for the engine to fit cloth to curves the wearer declares and to
 *   release a body from any attachment. Then those curves, contact sites and
 *   attachments replace this type.
 */
export interface IAutoMovieCompilerWaterPool {
  /** Prepare a closed rectangular pool centred at the supplied world waterline. */
  preparePool(
    input: IAutoMovieCompilerWaterPool.IRequest,
  ): IAutoMovieResult<IAutoMovieCompilerWaterPool.IPool, IAutoMovieConstraintError, null>;
}

export namespace IAutoMovieCompilerWaterPool {
  export interface IRequest {
    readonly id: string;
    readonly center: IAutoMovieVector3;
    readonly width: number;
    readonly length: number;
    readonly columns: number;
    readonly rows: number;
    readonly depth: number;
    readonly fixedStepDuration: number;
    readonly end: number;
    readonly spray?: Omit<IAutoMovieFluidSpray, "column" | "row">;
    readonly waves?: {
      readonly field: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea;
      readonly cellsPerWave: number;
    };
  }

  export interface IPool {
    readonly domain: IAutoMovieFluidDomain;
    readonly rest: IAutoMovieFluidSurface;
    ocean(surface: IAutoMovieMotionMoved.ISurface, time: number, step: number): IAutoMovieFluidSurface;
    wake(
      surface: IAutoMovieMotionMoved.ISurface,
      headingDegrees: number,
    ): (root: IAutoMovieVector3, time: number, step: number) =>
      IAutoMovieResult<IAutoMovieFluidSurface, IAutoMovieConstraintError, null>;
  }
}

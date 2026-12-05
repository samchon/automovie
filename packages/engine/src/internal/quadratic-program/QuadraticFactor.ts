import type { IQuadraticIterationFactor } from "./IQuadraticIterationFactor";
import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

/** Bind numeric coefficients with snapshot and solve-local factor paths. */
export class QuadraticFactor implements IAutoMovieCreateQuadraticFactor.IResult {
  public constructor(
    public nonzeros: number,
    public update: IAutoMovieCreateQuadraticFactor.IResult["update"],
    public readonly prepareIteration: () => IQuadraticIterationFactor,
  ) {}
}

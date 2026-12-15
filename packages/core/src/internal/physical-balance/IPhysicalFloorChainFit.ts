import type {
  IAutoMoviePhysicalSimulationError,
  IAutoMovieResult,
  IAutoMovieSolvePhysicalArticulationTargets,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalFloorChainTarget } from "../../physics/constraint/AutoMovieCorePhysicalFloorChainTarget";

export interface IPhysicalFloorChainFit {
  solve(
    moment: AutoMovieCorePhysicalFloorChainTarget.MomentInput,
  ): IAutoMovieResult<
    IAutoMovieSolvePhysicalArticulationTargets.IResult,
    IAutoMoviePhysicalSimulationError,
    IAutoMovieSolvePhysicalArticulationTargets.IResult | null
  >;
  residual(
    moment: AutoMovieCorePhysicalFloorChainTarget.MomentInput,
    clearance?: number,
  ): IAutoMovieResult<number, IAutoMoviePhysicalSimulationError, null>;
}

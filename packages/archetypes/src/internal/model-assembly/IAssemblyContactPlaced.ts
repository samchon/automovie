import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAssemblyContactKernel } from "./IAssemblyContactKernel";

/** A query-local placement, with current broad-phase bounds in model metres. */
export interface IAssemblyContactPlaced {
  readonly kernel: IAssemblyContactKernel;
  readonly pose: IAutoMovieRigidTransform;
  readonly bounds: IAutoMoviePhysicalShapeBounds.IResult;
}

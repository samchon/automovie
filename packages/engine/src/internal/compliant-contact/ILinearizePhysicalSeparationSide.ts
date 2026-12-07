import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  ILinearizePhysicalSeparationWitness,
} from "./ILinearizePhysicalSeparationWitness";

export interface ILinearizePhysicalSeparationSide {
  separation: number;
  normal: IAutoMovieVector3;
  witnesses: readonly ILinearizePhysicalSeparationWitness[];
}

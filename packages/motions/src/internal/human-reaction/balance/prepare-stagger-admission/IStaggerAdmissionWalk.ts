import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  IStaggerRecoveryStep,
} from "../stagger-recover/IStaggerRecoveryStep";

/**
 * The record of `IStaggerAdmissionWalk`'s site.
 */
export type IStaggerAdmissionWalk = {
  steps: readonly IStaggerRecoveryStep[];
  trajectory: (t: number) => IAutoMovieVector3;
  pressure: (t: number) => IAutoMovieVector3;
  extrapolated: (t: number) => IAutoMovieVector3;
  centre: IAutoMovieVector3;
};

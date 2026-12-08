import type {
  IAutoMoviePhysicalCoupledTargetFit,
  IAutoMoviePhysicalCoupledTargetFitRefused,
} from "@automovie/interface";

export type PlanPhysicalCoupledTargetsRefusal = Omit<
  IAutoMoviePhysicalCoupledTargetFitRefused,
  keyof IAutoMoviePhysicalCoupledTargetFit.IInterval
>;

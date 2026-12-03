import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";
import { type IWalkStepsPelvisPelvis } from "./IWalkStepsPelvisPelvis";
import type { IWalkStepsOpening } from "./IWalkStepsOpening";

export interface IWalkStepsPlanResult extends Omit<
  IAutoMovieMotionHumanWalkSteps.IPlan,
  "foot" | "root"
> {
  opening: IWalkStepsOpening;
  rockers: Record<AutoMovieHumanSide, number[]>;
  walked: readonly number[];
  foot: IWalkStepsPelvisPelvis["foot"];
  root: IWalkStepsPelvisPelvis["root"];
}

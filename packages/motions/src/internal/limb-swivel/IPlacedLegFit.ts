import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { ArmFitInput } from "../arm-pose-planning/ArmFitInput";

/** One admitted leg-only knot, retained from placement through settlement. */
export interface IPlacedLegFit {
  body: IAutoMovieMotionHumanBody;
  input: ArmFitInput;
  placed: readonly (IAutoMovieSwivelSeed | undefined)[];
}

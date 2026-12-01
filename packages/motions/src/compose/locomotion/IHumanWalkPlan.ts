import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanWalkPrint } from "./IHumanWalkPrint";
import type { IHumanWalkStep } from "./IHumanWalkStep";

/*
 * A walk's footfalls as data, seconds counted from the first foot's leaving
 * (`planHumanWalk`).
 */
export interface IHumanWalkPlan {
  /*
   * Seconds one step takes.
   */
  period: number;

  /*
   * Metres one step covers.
   */
  stride: number;

  /*
   * Seconds to the last foot's landing.
   */
  seconds: number;

  /*
   * The stance each foot starts in, the one that leaves first before the other.
   */
  entered: readonly [IHumanWalkPrint, IHumanWalkPrint];

  /*
   * The steps in time order; the last one closes the feet.
   */
  steps: readonly IHumanWalkStep[];
}

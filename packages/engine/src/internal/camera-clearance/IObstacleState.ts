import type { IAutoMovieCameraClearanceEvaluation } from "@automovie/interface";

/**
 * One obstacle's world box at one instant, as the evaluator reads it.
 */
export type IObstacleState = IAutoMovieCameraClearanceEvaluation["samples"][number]["obstacles"][number];

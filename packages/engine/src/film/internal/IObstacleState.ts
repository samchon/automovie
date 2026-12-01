import type { IEvaluation } from "./IEvaluation";

/*
 * One obstacle's world box at one instant, as the evaluator reads it.
 */
export type IObstacleState = IEvaluation["samples"][number]["obstacles"][number];

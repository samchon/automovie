import type { IHandgunActionsEstimatesDoor } from "./IHandgunActionsEstimatesDoor";
import type { IHandgunActionsEstimatesTrigger } from "./IHandgunActionsEstimatesTrigger";

/** The `ESTIMATES`. */
export interface IHandgunActionsEstimates {
  bore: number;
  spur: number;
  chamber: number;
  cylinder: number;
  gate: number;
  stock: number;
  fore: number;
  grip: number;
  density: number;
  frame: number;
  barrel: number;
  hammer: number;
  tip: number;
  door: Readonly<IHandgunActionsEstimatesDoor>;
  trigger: Readonly<IHandgunActionsEstimatesTrigger>;
  sight: number;
}
